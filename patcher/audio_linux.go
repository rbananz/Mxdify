//go:build linux

package main

// Linux: read the default output's monitor source through parec (PulseAudio / PipeWire-Pulse)
// or pw-record (PipeWire), as raw 32-bit float mono at 48 kHz.

import (
	"encoding/binary"
	"errors"
	"io"
	"math"
	"os/exec"
	"sync"
)

type pipeCapture struct {
	cmd  *exec.Cmd
	name string
	mu   sync.Mutex
	buf  []float32
	err  error
}

func audioSupported() bool {
	for _, b := range []string{"parec", "pw-record"} {
		if _, err := exec.LookPath(b); err == nil {
			return true
		}
	}
	return false
}

func openCapture() (audioCapture, error) {
	tries := [][]string{
		{"parec", "--device=@DEFAULT_MONITOR@", "--format=float32le", "--channels=1", "--rate=48000", "--latency-msec=20"},
		{"pw-record", "-P", "{ stream.capture.sink = true }", "--format", "f32", "--channels", "1", "--rate", "48000", "-"},
	}
	for _, args := range tries {
		if _, err := exec.LookPath(args[0]); err != nil {
			continue
		}
		cmd := exec.Command(args[0], args[1:]...)
		out, err := cmd.StdoutPipe()
		if err != nil {
			continue
		}
		if err := cmd.Start(); err != nil {
			continue
		}
		c := &pipeCapture{cmd: cmd, name: "Your speakers (" + args[0] + ")"}
		go c.read(out)
		return c, nil
	}
	return nil, errors.New("install PulseAudio or PipeWire tools (parec or pw-record) to let visualizers hear the music")
}

func (c *pipeCapture) read(r io.Reader) {
	b := make([]byte, 4096)
	for {
		n, err := io.ReadFull(r, b)
		if n > 0 {
			c.mu.Lock()
			for i := 0; i+4 <= n; i += 4 {
				c.buf = append(c.buf, math.Float32frombits(binary.LittleEndian.Uint32(b[i:])))
			}
			if len(c.buf) > 96000 {
				c.buf = c.buf[len(c.buf)-48000:]
			}
			c.mu.Unlock()
		}
		if err != nil {
			c.mu.Lock()
			c.err = errors.New("the audio monitor stopped")
			c.mu.Unlock()
			return
		}
	}
}

func (c *pipeCapture) Rate() int     { return 48000 }
func (c *pipeCapture) Name() string  { return c.name }
func (c *pipeCapture) Changed() bool { return false }
func (c *pipeCapture) Read(dst []float32) (int, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	n := copy(dst, c.buf)
	c.buf = c.buf[n:]
	if n == 0 && c.err != nil {
		return 0, c.err
	}
	return n, nil
}
func (c *pipeCapture) Close() {
	if c.cmd.Process != nil {
		c.cmd.Process.Kill()
		c.cmd.Wait()
	}
}
