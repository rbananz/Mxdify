package main

import (
	"errors"
	"fmt"
	"io"
	"os"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

// Discord exposes its Rich Presence socket as a named pipe on Windows.
//
// A pipe opened with os.OpenFile is synchronous: while one goroutine is blocked in ReadFile,
// a WriteFile on the same handle waits for that read to finish. Our reader would block the
// handshake we send, and Discord gives up with "Handshake timeout". So we only call ReadFile
// when PeekNamedPipe says data is already waiting; writes then never queue behind a read.

var procPeekNamedPipe = syscall.NewLazyDLL("kernel32.dll").NewProc("PeekNamedPipe")

type winPipe struct {
	f      *os.File
	mu     sync.Mutex
	closed bool
}

func (p *winPipe) available() (int, error) {
	var avail uint32
	r, _, err := procPeekNamedPipe.Call(p.f.Fd(), 0, 0, 0, uintptr(unsafe.Pointer(&avail)), 0)
	if r == 0 {
		return 0, err
	}
	return int(avail), nil
}

func (p *winPipe) Read(b []byte) (int, error) {
	for {
		p.mu.Lock()
		closed := p.closed
		p.mu.Unlock()
		if closed {
			return 0, io.EOF
		}
		n, err := p.available()
		if err != nil {
			return 0, io.EOF // pipe broken: Discord quit
		}
		if n > 0 {
			if n < len(b) {
				b = b[:n]
			}
			return p.f.Read(b)
		}
		time.Sleep(25 * time.Millisecond)
	}
}

func (p *winPipe) Write(b []byte) (int, error) { return p.f.Write(b) }

func (p *winPipe) Close() error {
	p.mu.Lock()
	if p.closed {
		p.mu.Unlock()
		return nil
	}
	p.closed = true
	p.mu.Unlock()
	return p.f.Close()
}

func dialIPC(i int) (io.ReadWriteCloser, error) {
	f, err := os.OpenFile(fmt.Sprintf(`\\.\pipe\discord-ipc-%d`, i), os.O_RDWR, 0)
	if err != nil {
		return nil, err
	}
	p := &winPipe{f: f}
	if _, err := p.available(); err != nil {
		f.Close()
		return nil, errors.New("not a pipe")
	}
	return p, nil
}
