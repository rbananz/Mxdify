// Mxdify patcher — adds Mxdify to the official Spotify desktop app.
// Single self-contained binary (the Mxdify runtime is embedded). No Node, no dependencies.
//
//	prism apply     install / update Mxdify (re-run after Spotify updates)
//	prism ensure    like apply, but does nothing if Mxdify is already there (used at sign-in)
//	prism restore   put the original Spotify files back
//	prism status    show what's installed where
//
// Flags: --spotify <path>  --no-restart  --notify (show a dialog with the result)  --log <file>
//
// Exit codes: 0 ok · 1 error · 2 Spotify not found · 3 permission denied · 4 Microsoft Store Spotify
package main

import (
	"archive/zip"
	"bytes"
	_ "embed"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"runtime/debug"
	"sort"
	"strings"
	"time"
)

const version = "0.3.4"

//go:embed assets/mxdify.js
var runtimeJS []byte

const (
	markStart    = "<!-- prism:start -->"
	markEnd      = "<!-- prism:end -->"
	backupSuffix = ".prism-backup"
)

const (
	exitOK = iota
	exitError
	exitNotFound
	exitPermission
	exitStore
)

var (
	logFile io.Writer = io.Discard
	quiet   bool
)

func say(format string, a ...any) {
	msg := fmt.Sprintf(format, a...)
	if !quiet {
		fmt.Println(msg)
	}
	fmt.Fprintf(logFile, "%s  %s\n", time.Now().Format("2006-01-02 15:04:05"), msg)
}

type exitErr struct {
	code int
	msg  string
}

func (e *exitErr) Error() string { return e.msg }

/* ---------------------------------------------------------------- */
/* Locating Spotify                                                  */
/* ---------------------------------------------------------------- */

func home() string { h, _ := os.UserHomeDir(); return h }

func candidates() []string {
	switch runtime.GOOS {
	case "windows":
		appdata := os.Getenv("APPDATA")
		local := os.Getenv("LOCALAPPDATA")
		return []string{filepath.Join(appdata, "Spotify", "Apps"), filepath.Join(local, "Spotify", "Apps")}
	case "darwin":
		return []string{"/Applications/Spotify.app/Contents/Resources/Apps", filepath.Join(home(), "Applications/Spotify.app/Contents/Resources/Apps")}
	default:
		return []string{
			"/opt/spotify/Apps", "/usr/share/spotify/Apps", "/usr/lib/spotify/Apps", "/usr/local/share/spotify/Apps",
			"/var/lib/flatpak/app/com.spotify.Client/x86_64/stable/active/files/extra/share/spotify/Apps",
			filepath.Join(home(), ".local/share/flatpak/app/com.spotify.Client/x86_64/stable/active/files/extra/share/spotify/Apps"),
			filepath.Join(home(), ".local/share/spotify-launcher/install/usr/share/spotify/Apps"),
		}
	}
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

func findApps(override string) (string, error) {
	if override != "" {
		p, _ := filepath.Abs(override)
		if exists(filepath.Join(p, "Apps")) {
			p = filepath.Join(p, "Apps")
		}
		if !exists(p) {
			return "", &exitErr{exitNotFound, "path not found: " + p}
		}
		return p, nil
	}
	for _, c := range candidates() {
		if exists(filepath.Join(c, "xpui.spa")) || exists(filepath.Join(c, "xpui", "index.html")) {
			return c, nil
		}
	}
	if runtime.GOOS == "windows" {
		if m, _ := filepath.Glob(filepath.Join(os.Getenv("LOCALAPPDATA"), "Packages", "SpotifyAB.SpotifyMusic_*")); len(m) > 0 {
			return "", &exitErr{exitStore, "You have the Microsoft Store version of Spotify, which Windows locks. Install the regular version from spotify.com/download, then run Mxdify again."}
		}
	}
	if exists("/snap/spotify") {
		return "", &exitErr{exitNotFound, "The Snap version of Spotify is read-only. Use the .deb, AUR or Flatpak version instead."}
	}
	return "", &exitErr{exitNotFound, "Spotify desktop wasn't found. Install it from spotify.com/download (or pass --spotify <folder>)."}
}

func configDir() string {
	switch runtime.GOOS {
	case "windows":
		return filepath.Join(os.Getenv("APPDATA"), "mxdify")
	case "darwin":
		return filepath.Join(home(), "Library", "Application Support", "mxdify")
	default:
		if x := os.Getenv("XDG_CONFIG_HOME"); x != "" {
			return filepath.Join(x, "mxdify")
		}
		return filepath.Join(home(), ".config", "mxdify")
	}
}

type payloadFile struct {
	path string
	data []byte
}

func payload() []payloadFile {
	files := []payloadFile{{"mxdify/mxdify.js", runtimeJS}}
	dir := filepath.Join(configDir(), "extensions")
	entries, _ := os.ReadDir(dir)
	names := []string{}
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(e.Name(), ".js") {
			names = append(names, e.Name())
		}
	}
	sort.Strings(names)
	for _, n := range names {
		if b, err := os.ReadFile(filepath.Join(dir, n)); err == nil {
			files = append(files, payloadFile{"mxdify/ext/" + n, b})
		}
	}
	return files
}

/* ---------------------------------------------------------------- */
/* index.html injection                                              */
/* ---------------------------------------------------------------- */

func strip(html string) string {
	a, b := strings.Index(html, markStart), strings.Index(html, markEnd)
	if a >= 0 && b > a {
		return html[:a] + html[b+len(markEnd):]
	}
	return html
}

func inject(html string, files []payloadFile) string {
	html = strip(html)
	var sb strings.Builder
	sb.WriteString(markStart)
	for _, f := range files {
		sb.WriteString(`<script src="` + f.path + `"></script>`)
	}
	sb.WriteString(markEnd)
	if i := strings.LastIndex(html, "</body>"); i >= 0 {
		return html[:i] + sb.String() + html[i:]
	}
	return html + sb.String()
}

func isPatched(html string) bool { return strings.Contains(html, markStart) }

/* ---------------------------------------------------------------- */
/* xpui.spa (zip) patching                                           */
/* ---------------------------------------------------------------- */

func readIndex(spa string) (string, error) {
	r, err := zip.OpenReader(spa)
	if err != nil {
		return "", err
	}
	defer r.Close()
	for _, f := range r.File {
		if f.Name == "index.html" {
			rc, err := f.Open()
			if err != nil {
				return "", err
			}
			defer rc.Close()
			b, err := io.ReadAll(rc)
			return string(b), err
		}
	}
	return "", errors.New("index.html not found inside xpui.spa")
}

// rewriteSpa copies every original entry byte-for-byte (no recompression),
// replaces index.html and adds/removes Mxdify's files.
// patchedVersion is the Mxdify version currently injected into Spotify ("" if unknown).
func patchedVersion(st *status) string {
	if st.mode == "spa" {
		r, err := zip.OpenReader(st.target)
		if err != nil {
			return ""
		}
		defer r.Close()
		for _, f := range r.File {
			if f.Name == "mxdify/mxdify.js" {
				rc, err := f.Open()
				if err != nil {
					return ""
				}
				defer rc.Close()
				b, _ := io.ReadAll(io.LimitReader(rc, 4<<20))
				return runtimeVersionIn(b)
			}
		}
		return ""
	}
	b, _ := os.ReadFile(filepath.Join(st.target, "mxdify", "mxdify.js"))
	return runtimeVersionIn(b)
}

func rewriteSpa(spa string, html string, files []payloadFile) error {
	r, err := zip.OpenReader(spa)
	if err != nil {
		return err
	}
	var buf bytes.Buffer
	w := zip.NewWriter(&buf)
	hdr := &zip.FileHeader{Name: "index.html", Method: zip.Deflate, Modified: time.Now()}
	iw, err := w.CreateHeader(hdr)
	if err != nil {
		r.Close()
		return err
	}
	io.WriteString(iw, html)
	for _, f := range r.File {
		if f.Name == "index.html" || (strings.HasPrefix(f.Name, "prism/") || strings.HasPrefix(f.Name, "tintify/") || strings.HasPrefix(f.Name, "mxdify/")) {
			continue
		}
		raw, err := f.OpenRaw()
		if err != nil {
			r.Close()
			return err
		}
		fh := f.FileHeader
		dst, err := w.CreateRaw(&fh)
		if err != nil {
			r.Close()
			return err
		}
		if _, err := io.Copy(dst, raw); err != nil {
			r.Close()
			return err
		}
	}
	r.Close()
	for _, pf := range files {
		fw, err := w.CreateHeader(&zip.FileHeader{Name: pf.path, Method: zip.Deflate, Modified: time.Now()})
		if err != nil {
			return err
		}
		fw.Write(pf.data)
	}
	if err := w.Close(); err != nil {
		return err
	}
	// sanity check before touching the real file
	if _, err := zip.NewReader(bytes.NewReader(buf.Bytes()), int64(buf.Len())); err != nil {
		return fmt.Errorf("refusing to write a broken archive: %w", err)
	}
	tmp := spa + ".prism-tmp"
	if err := os.WriteFile(tmp, buf.Bytes(), 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, spa)
}

func copyFile(src, dst string) error {
	b, err := os.ReadFile(src)
	if err != nil {
		return err
	}
	return os.WriteFile(dst, b, 0o644)
}

type status struct {
	mode, target    string
	patched, backup bool
}

func getStatus(apps string) (*status, error) {
	spa := filepath.Join(apps, "xpui.spa")
	if exists(spa) {
		html, err := readIndex(spa)
		if err != nil {
			return nil, err
		}
		return &status{"spa", spa, isPatched(html), exists(spa + backupSuffix)}, nil
	}
	dir := filepath.Join(apps, "xpui")
	if exists(filepath.Join(dir, "index.html")) {
		b, err := os.ReadFile(filepath.Join(dir, "index.html"))
		if err != nil {
			return nil, err
		}
		return &status{"folder", dir, isPatched(string(b)), exists(filepath.Join(dir, "index.html"+backupSuffix))}, nil
	}
	return nil, &exitErr{exitNotFound, "no xpui bundle inside " + apps}
}

func patch(st *status) (int, error) {
	files := payload()
	if st.mode == "spa" {
		html, err := readIndex(st.target)
		if err != nil {
			return 0, err
		}
		if !isPatched(html) {
			if err := copyFile(st.target, st.target+backupSuffix); err != nil {
				return 0, err
			}
			say("  backup saved → %s", st.target+backupSuffix)
		}
		return len(files), rewriteSpa(st.target, inject(html, files), files)
	}
	idx := filepath.Join(st.target, "index.html")
	b, err := os.ReadFile(idx)
	if err != nil {
		return 0, err
	}
	html := string(b)
	if !isPatched(html) {
		if err := copyFile(idx, idx+backupSuffix); err != nil {
			return 0, err
		}
	}
	os.RemoveAll(filepath.Join(st.target, "prism"))
	os.RemoveAll(filepath.Join(st.target, "mxdify"))
	for _, f := range files {
		dst := filepath.Join(st.target, filepath.FromSlash(f.path))
		os.MkdirAll(filepath.Dir(dst), 0o755)
		if err := os.WriteFile(dst, f.data, 0o644); err != nil {
			return 0, err
		}
	}
	return len(files), os.WriteFile(idx, []byte(inject(html, files)), 0o644)
}

func restore(st *status) error {
	if st.mode == "spa" {
		if st.backup {
			return copyFile(st.target+backupSuffix, st.target)
		}
		html, err := readIndex(st.target)
		if err != nil {
			return err
		}
		return rewriteSpa(st.target, strip(html), nil)
	}
	idx := filepath.Join(st.target, "index.html")
	b, err := os.ReadFile(idx)
	if err != nil {
		return err
	}
	os.RemoveAll(filepath.Join(st.target, "prism"))
	os.RemoveAll(filepath.Join(st.target, "mxdify"))
	return os.WriteFile(idx, []byte(strip(string(b))), 0o644)
}

/* ---------------------------------------------------------------- */
/* Process control                                                   */
/* ---------------------------------------------------------------- */

func run(name string, args ...string) string {
	cmd := exec.Command(name, args...)
	hideWindow(cmd)
	out, _ := cmd.Output()
	return string(out)
}

func spotifyRunning() bool {
	switch runtime.GOOS {
	case "windows":
		return strings.Contains(strings.ToLower(run("tasklist", "/FI", "IMAGENAME eq Spotify.exe", "/NH")), "spotify.exe")
	case "darwin":
		return strings.TrimSpace(run("pgrep", "-x", "Spotify")) != ""
	default:
		return strings.TrimSpace(run("pgrep", "-x", "spotify")) != ""
	}
}

func killSpotify() {
	switch runtime.GOOS {
	case "windows":
		run("taskkill", "/F", "/IM", "Spotify.exe")
	case "darwin":
		run("pkill", "-x", "Spotify")
	default:
		run("pkill", "-x", "spotify")
	}
	for i := 0; i < 20 && spotifyRunning(); i++ {
		time.Sleep(250 * time.Millisecond)
	}
	time.Sleep(700 * time.Millisecond) // let Windows release file handles
}

func launchSpotify(apps string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command(filepath.Join(filepath.Dir(apps), "Spotify.exe"))
	case "darwin":
		cmd = exec.Command("open", "-a", "Spotify")
	default:
		if strings.Contains(apps, "flatpak") {
			cmd = exec.Command("flatpak", "run", "com.spotify.Client")
		} else {
			cmd = exec.Command("spotify")
		}
	}
	_ = cmd.Start()
}

/* ---------------------------------------------------------------- */
/* Commands                                                          */
/* ---------------------------------------------------------------- */

func permissionHelp(apps string) string {
	if runtime.GOOS == "windows" {
		return "Windows blocked writing to Spotify's files. Make sure Spotify is fully closed (check the system tray) and try again."
	}
	// Never suggest chmod a+w: that would let every account on the computer change Spotify.
	return fmt.Sprintf("No permission to change Spotify's files in %s.\n"+
		"Either run it once with your password:\n  sudo mxdify apply\n"+
		"or give only your own account write access, so Mxdify can also repair itself after Spotify updates:\n  sudo chown -R \"$(id -un)\" %q", apps, apps)
}

func cmdApply(spotify string, noRestart, onlyIfNeeded bool) error {
	apps, err := findApps(spotify)
	if err != nil {
		return err
	}
	st, err := getStatus(apps)
	if err != nil {
		return err
	}
	if onlyIfNeeded && st.patched {
		// Re-inject only when this binary carries a newer Mxdify and Spotify is closed
		// (newer features already reach a running Spotify through live updates).
		pv := patchedVersion(st)
		if pv == "" || !newerVersion(version, pv) || spotifyRunning() {
			say("Mxdify is already installed — nothing to do.")
			return nil
		}
		say("Updating the Mxdify inside Spotify %s → %s", pv, version)
		noRestart = true
	}
	say("Mxdify %s → %s", version, st.target)
	wasRunning := spotifyRunning()
	if wasRunning {
		say("  closing Spotify…")
		killSpotify()
	}
	n, err := patch(st)
	if err != nil {
		if errors.Is(err, fs.ErrPermission) {
			return &exitErr{exitPermission, permissionHelp(apps)}
		}
		return err
	}
	say("✔ Mxdify installed (%d file(s))", n)
	if !noRestart && (wasRunning || !onlyIfNeeded) {
		say("  starting Spotify…")
		launchSpotify(apps)
	}
	return nil
}

func cmdRestore(spotify string, noRestart bool) error {
	apps, err := findApps(spotify)
	if err != nil {
		return err
	}
	st, err := getStatus(apps)
	if err != nil {
		return err
	}
	if !st.patched {
		say("Spotify isn't patched by Mxdify — nothing to restore.")
		return nil
	}
	wasRunning := spotifyRunning()
	if wasRunning {
		killSpotify()
	}
	if err := restore(st); err != nil {
		if errors.Is(err, fs.ErrPermission) {
			return &exitErr{exitPermission, permissionHelp(apps)}
		}
		return err
	}
	say("✔ Spotify restored to its original files.")
	if !noRestart && wasRunning {
		launchSpotify(apps)
	}
	return nil
}

func cmdStatus(spotify string) error {
	apps, err := findApps(spotify)
	if err != nil {
		return err
	}
	st, err := getStatus(apps)
	if err != nil {
		return err
	}
	yes := map[bool]string{true: "yes", false: "no"}
	fmt.Printf("Mxdify %s\n  Spotify:   %s\n  Bundle:    %s (%s)\n  Installed: %s\n  Backup:    %s\n  Running:   %s\n  Extensions folder: %s\n",
		version, apps, st.target, st.mode, yes[st.patched], yes[st.backup], yes[spotifyRunning()], filepath.Join(configDir(), "extensions"))
	return nil
}

func main() {
	args := os.Args[1:]
	cmd := "help"
	if len(args) > 0 && !strings.HasPrefix(args[0], "-") {
		cmd, args = args[0], args[1:]
	}
	fl := flag.NewFlagSet("mxdify", flag.ContinueOnError)
	spotify := fl.String("spotify", "", "Spotify install folder")
	noRestart := fl.Bool("no-restart", false, "don't relaunch Spotify")
	notify := fl.Bool("notify", false, "show a dialog with the result")
	logPath := fl.String("log", "", "append a log to this file")
	fl.BoolVar(&quiet, "quiet", false, "no console output")
	if err := fl.Parse(args); err != nil {
		os.Exit(exitError)
	}
	if *logPath != "" {
		if f, err := os.OpenFile(*logPath, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644); err == nil {
			defer f.Close()
			logFile = f
		}
	}

	var err error
	switch cmd {
	case "apply", "install":
		setAutoKeep(true)
		err = cmdApply(*spotify, *noRestart, false)
	case "ensure":
		// Sign-in: first pick up new app files (Windows), then make sure Mxdify is in Spotify.
		if v, uerr := selfUpdate(false); uerr != nil {
			say("  update check failed: %v", uerr)
		} else if v != "" {
			err = relaunchSelf(os.Args[1:]...)
			break
		}
		err = cmdApply(*spotify, *noRestart, true)
	case "update", "upgrade":
		// newest app files (Windows release builds), then re-inject
		var v string
		if v, err = cmdUpdate(); err == nil && v == "" {
			err = cmdApply(*spotify, *noRestart, false)
		}
	case "restore", "uninstall":
		setAutoKeep(false) // you asked for plain Spotify: don't put Mxdify back after the next Spotify update
		err = cmdRestore(*spotify, *noRestart)
	case "auto":
		err = cmdAuto(fl.Arg(0))
	case "updates":
		err = cmdUpdates(fl.Arg(0))
	case "status":
		err = cmdStatus(*spotify)
	case "presence":
		// It runs all day in the background: collect garbage sooner and keep the heap small.
		debug.SetGCPercent(50)
		debug.SetMemoryLimit(24 << 20)
		err = cmdPresence(*spotify)
	case "version":
		fmt.Println(version)
	default:
		fmt.Printf(`Mxdify %s — themes & customization inside Spotify

  apply         Add Mxdify to the Spotify desktop app (or add it again)
  update        Get the newest Mxdify now and add it to Spotify (also: upgrade)
  restore       Take Mxdify out and put Spotify's original files back
  status        Is Mxdify in Spotify right now?
  auto on|off   Put Mxdify back by itself after Spotify updates (on unless you restore)
  updates on|off  Let Mxdify update itself automatically (on by default)
  version       Show the version
  ensure        Add Mxdify only if a Spotify update removed it (used at sign-in)
  presence      The background helper: Discord status, visualizers, auto-repair and
                updates (started at sign-in by the installer)

Updates are automatic: the Mxdify inside Spotify updates itself within a few hours of a
release, the helper fetches new app files every few hours, and if Spotify updates itself and
removes Mxdify, the helper puts it back.

  --spotify <path>  Spotify folder (if not auto-detected)
  --no-restart      Don't relaunch Spotify afterwards
  --notify          Show a dialog with the result
`, version)
		return
	}

	if err != nil {
		code := exitError
		var ee *exitErr
		if errors.As(err, &ee) {
			code = ee.code
		}
		say("✖ %s", err.Error())
		if *notify {
			showMessage("Mxdify for Spotify", err.Error(), true)
		}
		os.Exit(code)
	}
	if *notify && cmd != "status" {
		msg := "Mxdify is installed! Open Spotify and press Ctrl+Alt+P to customize."
		if cmd == "restore" || cmd == "uninstall" {
			msg = "Spotify has been restored to its original files."
		}
		showMessage("Mxdify for Spotify", msg, false)
	}
}
