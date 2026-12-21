package main

import (
	"fmt"
	"os"
	"path/filepath"
	"time"
)

// Keeping Mxdify in Spotify after Spotify updates itself.
//
// A Spotify update replaces its app files, and with them Mxdify. The background helper (which already
// runs from sign-in for Discord status and visualizers) watches those files. When an update removes
// Mxdify it puts it back: straight away when Spotify is closed or has only just restarted to update,
// otherwise as soon as Spotify closes, so nobody is cut off mid-song.
//
// "mxdify restore" turns this off (you asked for plain Spotify); "mxdify apply" turns it back on.
// "mxdify auto on|off" sets it directly.

func autoFlag() string { return filepath.Join(configDir(), "no-auto-repair") }

func autoKeepOn() bool { return !exists(autoFlag()) }

func setAutoKeep(on bool) {
	if on {
		os.Remove(autoFlag())
		return
	}
	os.MkdirAll(configDir(), 0o755)
	os.WriteFile(autoFlag(), []byte("Mxdify won't re-add itself after Spotify updates. Run `mxdify auto on` to change that.\n"), 0o644)
}

func cmdAuto(arg string) error {
	switch arg {
	case "on":
		setAutoKeep(true)
		say("✔ Mxdify will come back by itself after Spotify updates.")
	case "off":
		setAutoKeep(false)
		say("✔ Mxdify won't re-add itself after Spotify updates (run `mxdify apply` to add it by hand).")
	default:
		if autoKeepOn() {
			say("Auto-repair is on: Mxdify comes back by itself after Spotify updates. (`mxdify auto off` to stop)")
		} else {
			say("Auto-repair is off. (`mxdify auto on` to turn it on)")
		}
	}
	return nil
}

// spotifyFiles is a cheap fingerprint of Spotify's app files (size + time), so the watcher only
// opens them when they actually changed.
func spotifyFiles(apps string) (sig string, mod time.Time) {
	for _, p := range []string{filepath.Join(apps, "xpui.spa"), filepath.Join(apps, "xpui", "index.html")} {
		if fi, err := os.Stat(p); err == nil {
			return fmt.Sprintf("%s|%d|%d", p, fi.Size(), fi.ModTime().UnixNano()), fi.ModTime()
		}
	}
	return "", time.Time{}
}

// keepWatch is the decision logic, separate from the loop so it can be tested.
type keepWatch struct {
	known     string    // fingerprint last looked at
	changedAt time.Time // when we saw the files change (zero if they haven't while we watched)
	unpatched bool
	gaveUp    bool
	waiting   bool
}

// step returns what to do now: "" (nothing), "wait" (Spotify is in use) or "apply".
func (k *keepWatch) step(sig string, mod time.Time, now time.Time, patched func() (bool, error), running func() bool) string {
	if sig == "" {
		return ""
	}
	if sig != k.known {
		if k.known != "" {
			k.changedAt = now
		}
		k.known, k.gaveUp, k.waiting = sig, false, false
		p, err := patched()
		if err != nil {
			k.unpatched = false
			return ""
		}
		k.unpatched = !p
	}
	if !k.unpatched || k.gaveUp {
		return ""
	}
	if !running() {
		return "apply"
	}
	// Spotify is open. Updates land when it restarts, so files that changed in the last few minutes
	// mean it has only just started: a quick restart now is barely noticeable. Otherwise wait.
	fresh := (!k.changedAt.IsZero() && now.Sub(k.changedAt) < 3*time.Minute) || now.Sub(mod) < 3*time.Minute
	if fresh {
		return "apply"
	}
	if k.waiting {
		return ""
	}
	k.waiting = true
	return "wait"
}

func keepInstalled(spotifyDir string) {
	delay := 40 * time.Second // sign-in's own check runs first
	if d, err := time.ParseDuration(os.Getenv("MXDIFY_KEEP_DELAY")); err == nil {
		delay = d // tests
	}
	time.Sleep(delay)
	k := &keepWatch{}
	for ; ; time.Sleep(5 * time.Second) {
		if !autoKeepOn() {
			k.known = ""
			continue
		}
		apps, err := findApps(spotifyDir)
		if err != nil {
			continue
		}
		sig, mod := spotifyFiles(apps)
		running := false
		act := k.step(sig, mod, time.Now(), func() (bool, error) {
			st, err := getStatus(apps)
			if err != nil {
				return false, err
			}
			return st.patched, nil
		}, func() bool { running = spotifyRunning(); return running })
		switch act {
		case "wait":
			say("Spotify updated and removed Mxdify. It comes back when you close Spotify.")
		case "apply":
			say("Spotify updated and removed Mxdify, so putting it back")
			if err := cmdApply(spotifyDir, !running, false); err != nil {
				say("  couldn't put it back: %v (run `mxdify apply`)", err)
				k.gaveUp = true
				continue
			}
			k.known = "" // look again (our own change)
		}
	}
}
