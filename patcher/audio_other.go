//go:build !windows && !linux

package main

import "errors"

// macOS only lets apps hear other apps' sound through Screen Recording permission (ScreenCaptureKit),
// which a small helper shouldn't ask for. Visualizers there use the stand-in animation.
func audioSupported() bool { return false }

func openCapture() (audioCapture, error) {
	return nil, errors.New("visualizers can't hear the music on this system yet")
}
