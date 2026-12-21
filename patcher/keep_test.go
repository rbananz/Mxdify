package main

import (
	"runtime"
	"strings"
	"testing"
	"time"
)

func TestKeepWatch(t *testing.T) {
	t0 := time.Unix(1_800_000_000, 0)
	old := t0.Add(-48 * time.Hour)
	yes := func() (bool, error) { return true, nil }
	no := func() (bool, error) { return false, nil }
	on := func() bool { return true }
	off := func() bool { return false }

	k := &keepWatch{}
	if a := k.step("A", old, t0, yes, on); a != "" {
		t.Fatalf("patched: want nothing, got %q", a)
	}
	// Spotify updated while closed → put it back right away
	if a := k.step("B", old, t0.Add(time.Minute), no, off); a != "apply" {
		t.Fatalf("closed after update: want apply, got %q", a)
	}
	// our own patch → patched again → nothing
	k.known = ""
	if a := k.step("C", t0, t0.Add(70*time.Second), yes, off); a != "" {
		t.Fatalf("after apply: want nothing, got %q", a)
	}
	// Spotify restarted to update just now (files changed while we watched) → quick restart is fine
	if a := k.step("D", old, t0.Add(10*time.Minute), no, on); a != "apply" {
		t.Fatalf("just restarted to update: want apply, got %q", a)
	}
	// Mxdify missing while someone has been listening for a while → wait, say so once, then patch when closed
	k = &keepWatch{}
	if a := k.step("E", old, t0, no, on); a != "wait" {
		t.Fatalf("in use: want wait, got %q", a)
	}
	if a := k.step("E", old, t0.Add(5*time.Second), no, on); a != "" {
		t.Fatalf("in use again: want silence, got %q", a)
	}
	if a := k.step("E", old, t0.Add(10*time.Minute), no, off); a != "apply" {
		t.Fatalf("closed: want apply, got %q", a)
	}
	// files written minutes ago (fresh mtime) with Spotify open → apply
	k = &keepWatch{}
	if a := k.step("F", t0.Add(-30*time.Second), t0, no, on); a != "apply" {
		t.Fatalf("fresh files: want apply, got %q", a)
	}
	// a failed apply isn't retried until the files change again
	k.gaveUp = true
	if a := k.step("F", t0, t0.Add(time.Minute), no, off); a != "" {
		t.Fatalf("gave up: want nothing, got %q", a)
	}
	if a := k.step("G", t0, t0.Add(2*time.Minute), no, off); a != "apply" {
		t.Fatalf("new files after giving up: want apply, got %q", a)
	}
}

func TestBinAsset(t *testing.T) {
	if a := binAsset(); a == "" || a[:11] != "Mxdify-bin-" {
		t.Fatalf("bad asset name %q", a)
	}
}

// The permission tip must never open Spotify's files to every account on the computer.
func TestPermissionHelpIsSafe(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("Windows has its own message")
	}
	msg := permissionHelp("/opt/spotify/Apps")
	if strings.Contains(msg, "a+w") || strings.Contains(msg, "777") || strings.Contains(msg, "o+w") {
		t.Fatalf("unsafe tip: %s", msg)
	}
	if !strings.Contains(msg, "chown") || !strings.Contains(msg, "sudo mxdify apply") {
		t.Fatalf("tip lost its safe options: %s", msg)
	}
}
