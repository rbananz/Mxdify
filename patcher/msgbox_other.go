//go:build !windows

package main

import (
	"fmt"
	"os/exec"
)

func showMessage(title, text string, isError bool) { fmt.Println(title + ": " + text) }

func hideWindow(cmd *exec.Cmd) {}
