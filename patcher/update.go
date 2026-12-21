package main

// App-file updates (Windows).
//
// Most of Mxdify (themes, scenes, lyrics, profile, Discord status text …) updates live inside Spotify —
// see "Live updates" in runtime/mxdify.js. This file covers the rest: the patcher and the Discord helper
// themselves. mxdify-repair.exe checks the newest GitHub release at sign-in ("ensure") and every few
// hours from the Discord helper. A download is installed only when:
//   - SHA256SUMS.txt carries a valid ECDSA P-256 signature from the key built into this binary, and
//   - Mxdify-Windows.zip matches its line in SHA256SUMS.txt.
// Running .exe files can't be overwritten on Windows but can be renamed, so each is swapped as
// name.exe → name.exe.old, name.exe.new → name.exe; the .old files are cleaned up next time.

import (
	"archive/zip"
	"bytes"
	"crypto/ecdsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"time"
)

// Set at build time: -X main.updateRepo=owner/repo -X main.updateKey=<base64 SPKI DER>
var (
	updateRepo = ""
	updateKey  = ""
)

const updateEvery = 6 * time.Hour

func updatesConfigured() bool {
	return (runtime.GOOS == "windows" || runtime.GOOS == "linux" || runtime.GOOS == "darwin" || os.Getenv("MXDIFY_UPDATE_ANYOS") == "1") && strings.Count(updateRepo, "/") == 1 && !strings.Contains(updateRepo, "YOUR-GITHUB") &&
		updateKey != "" && !strings.HasPrefix(updateKey, "__")
}

// betaOrder: versions 2.x came before Mxdify switched to beta numbering (0.x), so 2.8.1 sorts as 0.1.8.1.
func betaOrder(v string) string {
	v = strings.TrimPrefix(v, "v")
	if strings.HasPrefix(v, "2.") {
		return "0.1." + strings.TrimPrefix(v, "2.")
	}
	return v
}

// newerVersion reports whether a > b for dotted versions like 0.2.1.
func newerVersion(a, b string) bool {
	pa, pb := strings.Split(betaOrder(a), "."), strings.Split(betaOrder(b), ".")
	for i := 0; i < len(pa) || i < len(pb); i++ {
		var x, y int
		if i < len(pa) {
			x, _ = strconv.Atoi(pa[i])
		}
		if i < len(pb) {
			y, _ = strconv.Atoi(pb[i])
		}
		if x != y {
			return x > y
		}
	}
	return false
}

func httpGet(url string, max int64) ([]byte, error) {
	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mxdify-Updater/"+version)
	c := &http.Client{Timeout: 2 * time.Minute}
	r, err := c.Do(req)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, fmt.Errorf("%s: HTTP %d", url, r.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(r.Body, max+1))
	if err != nil {
		return nil, err
	}
	if int64(len(b)) > max {
		return nil, errors.New("download too large")
	}
	return b, nil
}

func verifySums(sums, sigB64 []byte) error {
	der, err := base64.StdEncoding.DecodeString(updateKey)
	if err != nil {
		return err
	}
	pk, err := x509.ParsePKIXPublicKey(der)
	if err != nil {
		return err
	}
	ec, ok := pk.(*ecdsa.PublicKey)
	if !ok {
		return errors.New("update key is not ECDSA")
	}
	sig, err := base64.StdEncoding.DecodeString(strings.TrimSpace(string(sigB64)))
	if err != nil {
		return err
	}
	h := sha256.Sum256(sums)
	if !ecdsa.VerifyASN1(ec, h[:], sig) {
		return errors.New("SHA256SUMS signature does not match the built-in key")
	}
	return nil
}

func sumFor(sums []byte, name string) string {
	for _, ln := range strings.Split(string(sums), "\n") {
		f := strings.Fields(ln)
		if len(f) == 2 && strings.TrimPrefix(f[1], "*") == name {
			return strings.ToLower(f[0])
		}
	}
	return ""
}

func installDir() string {
	exe, err := os.Executable()
	if err != nil {
		return ""
	}
	if r, err := filepath.EvalSymlinks(exe); err == nil {
		exe = r
	}
	return filepath.Dir(exe)
}

func cleanOld(dir string) {
	filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err == nil && !d.IsDir() && (strings.HasSuffix(p, ".old") || strings.HasSuffix(p, ".new")) {
			os.Remove(p) // a still-running .old stays until next time
		}
		return nil
	})
}

// selfUpdate installs the newest release's app files next to this binary.
// It returns the new version when files were replaced, "" when nothing needed doing.
func selfUpdate(force bool) (string, error) {
	if !updatesConfigured() {
		return "", nil
	}
	dir := installDir()
	if dir == "" {
		return "", nil
	}
	if !force && !autoUpdatesOn() {
		return "", nil // you turned automatic program updates off (`mxdify updates off`); `mxdify update` still works
	}
	stamp := filepath.Join(dir, "update-check.txt")
	if fi, err := os.Stat(stamp); !force && err == nil && time.Since(fi.ModTime()) < updateEvery {
		return "", nil
	}
	if err := os.WriteFile(stamp, []byte(time.Now().UTC().Format(time.RFC3339)+"\r\n"), 0o644); err != nil {
		return "", nil // install folder not writable: leave it to the installer
	}
	lock := filepath.Join(dir, "update.lock")
	if fi, err := os.Stat(lock); err == nil && time.Since(fi.ModTime()) > 15*time.Minute {
		os.Remove(lock)
	}
	lf, err := os.OpenFile(lock, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o644)
	if err != nil {
		return "", nil // another copy is updating right now
	}
	lf.Close()
	defer os.Remove(lock)
	cleanOld(dir)

	api := "https://api.github.com"
	if o := os.Getenv("MXDIFY_UPDATE_API"); o != "" { // testing; downloads still need the built-in signature
		api = strings.TrimRight(o, "/")
	}
	b, err := httpGet(api+"/repos/"+updateRepo+"/releases/latest", 2<<20)
	if err != nil {
		return "", err
	}
	var rel struct {
		Tag    string `json:"tag_name"`
		Assets []struct {
			Name string `json:"name"`
			URL  string `json:"browser_download_url"`
		} `json:"assets"`
	}
	if err := json.Unmarshal(b, &rel); err != nil {
		return "", err
	}
	v := strings.TrimPrefix(rel.Tag, "v")
	if !newerVersion(v, version) {
		say("Mxdify app files are up to date (%s)", version)
		return "", nil
	}
	asset := func(name string) string {
		for _, a := range rel.Assets {
			if a.Name == name {
				return a.URL
			}
		}
		return ""
	}
	pkg := "Mxdify-Windows.zip"
	if runtime.GOOS != "windows" {
		pkg = binAsset() // Mac and Linux: the one program file
	}
	zipURL, sumsURL, sigURL := asset(pkg), asset("SHA256SUMS.txt"), asset("SHA256SUMS.sig")
	if zipURL == "" || sumsURL == "" || sigURL == "" {
		return "", fmt.Errorf("release %s is missing %s, SHA256SUMS.txt or SHA256SUMS.sig", rel.Tag, pkg)
	}
	sums, err := httpGet(sumsURL, 1<<20)
	if err != nil {
		return "", err
	}
	sig, err := httpGet(sigURL, 1<<16)
	if err != nil {
		return "", err
	}
	if err := verifySums(sums, sig); err != nil {
		return "", err
	}
	want := sumFor(sums, pkg)
	if want == "" {
		return "", errors.New(pkg + " is not listed in SHA256SUMS.txt")
	}
	say("  downloading Mxdify %s…", v)
	z, err := httpGet(zipURL, 200<<20)
	if err != nil {
		return "", err
	}
	got := sha256.Sum256(z)
	if hex.EncodeToString(got[:]) != want {
		return "", errors.New(pkg + " checksum mismatch")
	}
	if runtime.GOOS != "windows" {
		return v, replaceSelf(dir, z, v)
	}
	zr, err := zip.NewReader(bytes.NewReader(z), int64(len(z)))
	if err != nil {
		return "", err
	}
	// 1) write every file as .new  2) swap them in
	var staged []string
	for _, f := range zr.File {
		name := filepath.FromSlash(f.Name)
		if f.FileInfo().IsDir() || filepath.IsAbs(name) || strings.HasPrefix(filepath.Clean(name), "..") {
			continue
		}
		dest := filepath.Join(dir, name)
		if err := os.MkdirAll(filepath.Dir(dest), 0o755); err != nil {
			return "", err
		}
		rc, err := f.Open()
		if err != nil {
			return "", err
		}
		data, err := io.ReadAll(io.LimitReader(rc, 200<<20))
		rc.Close()
		if err != nil {
			return "", err
		}
		if err := os.WriteFile(dest+".new", data, 0o755); err != nil {
			return "", err
		}
		staged = append(staged, dest)
	}
	for _, dest := range staged {
		if exists(dest) {
			os.Remove(dest + ".old")
			if err := os.Rename(dest, dest+".old"); err != nil {
				return "", fmt.Errorf("couldn't replace %s: %w", filepath.Base(dest), err)
			}
		}
		if err := os.Rename(dest+".new", dest); err != nil {
			os.Rename(dest+".old", dest)
			return "", err
		}
	}
	say("✔ Mxdify app files updated to %s", v)
	return v, nil
}

// installedVersion is the version in VERSION.txt next to this binary (written by every install/update).
func installedVersion() string {
	b, err := os.ReadFile(filepath.Join(installDir(), "VERSION.txt"))
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(b))
}

var builtVersionRe = regexp.MustCompile(`const (?:BUILT_)?VERSION = '([0-9.]+)'`)

// runtimeVersionIn finds the Mxdify version inside an injected mxdify.js.
func runtimeVersionIn(js []byte) string {
	if m := builtVersionRe.FindSubmatch(js); m != nil {
		return string(m[1])
	}
	return ""
}

func cmdUpdate() (string, error) {
	if !updatesConfigured() {
		return "", nil
	}
	v, err := selfUpdate(true)
	if err != nil || v == "" {
		return v, err
	}
	return v, relaunchSelf(append([]string{"apply"}, os.Args[2:]...)...) // same options (e.g. --spotify)
}

// relaunchSelf runs the freshly installed binary with the given arguments and waits for it.
func relaunchSelf(args ...string) error {
	exe := filepath.Join(installDir(), filepath.Base(os.Args[0]))
	if !strings.HasSuffix(strings.ToLower(exe), ".exe") && runtime.GOOS == "windows" {
		exe += ".exe"
	}
	cmd := exec.Command(exe, args...)
	cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
	return cmd.Run()
}

// binAsset is the release file holding this system's Mxdify program (Mac and Linux).
func binAsset() string {
	o, a := runtime.GOOS, runtime.GOARCH
	if o == "darwin" {
		o = "macos"
	}
	if a == "amd64" {
		a = "x64"
	}
	return "Mxdify-bin-" + o + "-" + a
}

// replaceSelf swaps in a new program file (verified by the caller). On Mac and Linux a running
// program can be replaced: the old one keeps running until it restarts.
func replaceSelf(dir string, data []byte, v string) error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	if r, err := filepath.EvalSymlinks(exe); err == nil {
		exe = r
	}
	if err := os.WriteFile(exe+".new", data, 0o755); err != nil {
		return err
	}
	if err := os.Rename(exe+".new", exe); err != nil {
		os.Remove(exe + ".new")
		return err
	}
	os.WriteFile(filepath.Join(dir, "VERSION.txt"), []byte(v+"\n"), 0o644)
	say("✔ Mxdify updated to %s", v)
	return nil
}

// Automatic updates of the Mxdify program itself can be switched off with `mxdify updates off`.
// The switch is a file in the install folder, so it survives updates and needs no settings.
func noUpdatesFile() string {
	if d := installDir(); d != "" {
		return filepath.Join(d, "no-auto-update")
	}
	return ""
}

func autoUpdatesOn() bool {
	f := noUpdatesFile()
	if f == "" {
		return true
	}
	_, err := os.Stat(f)
	return err != nil
}

func cmdUpdates(arg string) error {
	f := noUpdatesFile()
	switch arg {
	case "on":
		if f != "" {
			_ = os.Remove(f)
		}
		say("✔ Mxdify will update itself when you sign in and every few hours after.")
	case "off":
		if f == "" {
			return fmt.Errorf("Mxdify isn't installed in its usual folder, so there's nothing to switch off")
		}
		if err := os.WriteFile(f, []byte("Delete this file, or run `mxdify updates on`, to turn automatic updates back on.\r\n"), 0o644); err != nil {
			return err
		}
		say("✔ Mxdify won't update itself any more. Run `mxdify update` to update by hand.")
	default:
		if autoUpdatesOn() {
			say("Automatic updates are on. (`mxdify updates off` to stop them)")
		} else {
			say("Automatic updates are off. (`mxdify updates on` to turn them back on)")
		}
	}
	return nil
}
