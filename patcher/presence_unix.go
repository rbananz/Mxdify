//go:build !windows

package main

import (
	"fmt"
	"io"
	"net"
	"os"
	"path/filepath"
	"time"
)

// Discord exposes its Rich Presence socket as a unix socket in the runtime/temp folder.
// Flatpak and Snap installs put it in a sub-folder.
func dialIPC(i int) (io.ReadWriteCloser, error) {
	var dirs []string
	for _, env := range []string{"XDG_RUNTIME_DIR", "TMPDIR", "TMP", "TEMP"} {
		if v := os.Getenv(env); v != "" {
			dirs = append(dirs, v)
		}
	}
	dirs = append(dirs, "/tmp", fmt.Sprintf("/run/user/%d", os.Getuid()))
	subs := []string{"", "app/com.discordapp.Discord", "snap.discord", ".flatpak/com.discordapp.Discord/xdg-run", "app/dev.vencord.Vesktop"}
	var last error = errNoDiscord
	for _, d := range dirs {
		for _, s := range subs {
			c, err := net.DialTimeout("unix", filepath.Join(d, s, fmt.Sprintf("discord-ipc-%d", i)), 2*time.Second)
			if err == nil {
				return c, nil
			}
			last = err
		}
	}
	return nil, last
}
