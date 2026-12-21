package main

// Discord status and visualizer audio helper ("mxdify presence").
//
// Spotify's web runtime can't reach Discord directly, so this small background helper listens on
// 127.0.0.1:47851. Mxdify inside Spotify posts what's playing; the helper forwards it to the Discord
// desktop app over Discord's local Rich Presence socket. Nothing leaves the computer except what
// Discord itself shows on your profile.

import (
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const presenceAddr = "127.0.0.1:47851"

/* ---------------- activity (validated: only what Discord accepts) ---------------- */

type rpTimestamps struct {
	Start int64 `json:"start,omitempty"`
	End   int64 `json:"end,omitempty"`
}
type rpAssets struct {
	LargeImage string `json:"large_image,omitempty"`
	LargeText  string `json:"large_text,omitempty"`
	SmallImage string `json:"small_image,omitempty"`
	SmallText  string `json:"small_text,omitempty"`
}
type rpButton struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}
type rpActivity struct {
	Type              int           `json:"type"`
	StatusDisplayType *int          `json:"status_display_type,omitempty"`
	Details           string        `json:"details,omitempty"`
	DetailsURL        string        `json:"details_url,omitempty"`
	State             string        `json:"state,omitempty"`
	StateURL          string        `json:"state_url,omitempty"`
	Timestamps        *rpTimestamps `json:"timestamps,omitempty"`
	Assets            *rpAssets     `json:"assets,omitempty"`
	Buttons           []rpButton    `json:"buttons,omitempty"`
}

func clip(s string, max int) string {
	s = strings.TrimSpace(strings.ToValidUTF8(s, ""))
	for utf8.RuneCountInString(s) > max {
		r := []rune(s)
		s = strings.TrimSpace(string(r[:max-1])) + "…"
	}
	if s != "" && utf8.RuneCountInString(s) < 2 { // Discord rejects 1-character fields
		s += "​"
	}
	return s
}

func httpsURL(s string, max int) string {
	if len(s) > max {
		return ""
	}
	u, err := url.Parse(s)
	if err != nil || u.Scheme != "https" || u.Host == "" {
		return ""
	}
	return s
}

func sanitizeActivity(a *rpActivity) *rpActivity {
	if a == nil {
		return nil
	}
	out := &rpActivity{Type: 2, Details: clip(a.Details, 128), State: clip(a.State, 128)}
	if a.Type == 0 || a.Type == 2 || a.Type == 3 {
		out.Type = a.Type
	}
	if d := a.StatusDisplayType; d != nil && *d >= 0 && *d <= 2 {
		v := *d
		out.StatusDisplayType = &v
	}
	if out.Details != "" {
		out.DetailsURL = httpsURL(a.DetailsURL, 256)
	}
	if out.State != "" {
		out.StateURL = httpsURL(a.StateURL, 256)
	}
	if t := a.Timestamps; t != nil && t.Start > 1e12 && t.Start < 1e14 {
		out.Timestamps = &rpTimestamps{Start: t.Start}
		if t.End > t.Start && t.End-t.Start < 24*3600*1000 {
			out.Timestamps.End = t.End
		}
	}
	if as := a.Assets; as != nil {
		x := &rpAssets{LargeImage: httpsURL(as.LargeImage, 300), SmallImage: httpsURL(as.SmallImage, 300)}
		if x.LargeImage != "" {
			x.LargeText = clip(as.LargeText, 128)
		}
		if x.SmallImage != "" {
			x.SmallText = clip(as.SmallText, 128)
		}
		if x.LargeImage != "" || x.SmallImage != "" {
			out.Assets = x
		}
	}
	for _, b := range a.Buttons {
		if len(out.Buttons) == 2 {
			break
		}
		if l, u := clip(b.Label, 32), httpsURL(b.URL, 512); l != "" && u != "" {
			out.Buttons = append(out.Buttons, rpButton{l, u})
		}
	}
	if out.Details == "" && out.State == "" {
		return nil
	}
	return out
}

/* ---------------- Discord IPC client ---------------- */

const (
	opHandshake = 0
	opFrame     = 1
	opClose     = 2
	opPing      = 3
	opPong      = 4
)

type ipc struct {
	conn     io.ReadWriteCloser
	wmu      sync.Mutex
	clientID string
	ready    chan string // username once Discord accepts the handshake
	closed   chan struct{}
	err      string
	once     sync.Once
}

func (c *ipc) write(op uint32, v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	hdr := make([]byte, 8)
	binary.LittleEndian.PutUint32(hdr[0:], op)
	binary.LittleEndian.PutUint32(hdr[4:], uint32(len(b)))
	c.wmu.Lock()
	defer c.wmu.Unlock()
	_, err = c.conn.Write(append(hdr, b...))
	return err
}

func (c *ipc) close(reason string) {
	c.once.Do(func() {
		if reason != "" {
			c.err = reason
		}
		c.conn.Close()
		close(c.closed)
	})
}

func (c *ipc) readLoop() {
	hdr := make([]byte, 8)
	for {
		if _, err := io.ReadFull(c.conn, hdr); err != nil {
			c.close("")
			return
		}
		op, n := binary.LittleEndian.Uint32(hdr[0:]), binary.LittleEndian.Uint32(hdr[4:])
		if n > 1<<20 {
			c.close("bad frame from Discord")
			return
		}
		body := make([]byte, n)
		if _, err := io.ReadFull(c.conn, body); err != nil {
			c.close("")
			return
		}
		switch op {
		case opPing:
			c.write(opPong, json.RawMessage(body))
		case opClose:
			var m struct {
				Code    int    `json:"code"`
				Message string `json:"message"`
			}
			json.Unmarshal(body, &m)
			msg := m.Message
			if m.Code == 4000 || strings.Contains(strings.ToLower(msg), "client id") {
				msg = "Discord didn't accept that Application ID"
			}
			c.close(msg)
			return
		case opFrame:
			var m struct {
				Cmd  string `json:"cmd"`
				Evt  string `json:"evt"`
				Data struct {
					User struct {
						Username   string `json:"username"`
						GlobalName string `json:"global_name"`
					} `json:"user"`
					Message string `json:"message"`
				} `json:"data"`
			}
			json.Unmarshal(body, &m)
			if m.Evt == "READY" {
				name := m.Data.User.GlobalName
				if name == "" {
					name = m.Data.User.Username
				}
				select {
				case c.ready <- name:
				default:
				}
			} else if m.Evt == "ERROR" {
				c.err = m.Data.Message
				say("discord: %s", m.Data.Message)
			}
		}
	}
}

var errNoDiscord = errors.New("Discord isn't running")

func dialDiscord(clientID string) (*ipc, string, error) {
	var last error = errNoDiscord
	for i := 0; i < 10; i++ {
		conn, err := dialIPC(i)
		if err != nil {
			continue
		}
		c := &ipc{conn: conn, clientID: clientID, ready: make(chan string, 1), closed: make(chan struct{})}
		go c.readLoop()
		if err := c.write(opHandshake, map[string]any{"v": 1, "client_id": clientID}); err != nil {
			c.close("")
			last = err
			continue
		}
		select {
		case name := <-c.ready:
			return c, name, nil
		case <-c.closed:
			if c.err != "" {
				return nil, "", errors.New(c.err)
			}
			last = errors.New("Discord closed the connection")
		case <-time.After(6 * time.Second):
			c.close("")
			last = errors.New("Discord didn't answer")
		}
	}
	return nil, "", last
}

/* ---------------- the helper ---------------- */

type presenceHelper struct {
	mu        sync.Mutex
	clientID  string
	activity  *rpActivity
	expires   time.Time
	status    string // idle | connecting | connected | no-discord | error
	user      string
	lastErr   string
	nextTry   time.Time
	conn      *ipc
	lastSent  string
	idleSince time.Time
	dialing   bool
}

func (p *presenceHelper) snapshot() map[string]any {
	p.mu.Lock()
	defer p.mu.Unlock()
	return map[string]any{"ok": true, "version": version, "discord": p.status, "user": p.user, "error": p.lastErr, "active": p.activity != nil && time.Now().Before(p.expires), "audio": audio.status()}
}

func (p *presenceHelper) disconnect() {
	if p.conn != nil {
		p.conn.close("")
		p.conn = nil
	}
	p.lastSent = ""
	p.user = ""
}

func (p *presenceHelper) step() {
	p.mu.Lock()
	defer p.mu.Unlock()
	now := time.Now()
	want := p.activity != nil && now.Before(p.expires) && p.clientID != ""
	if p.conn != nil {
		select {
		case <-p.conn.closed:
			if p.conn.err != "" {
				p.lastErr = p.conn.err
			}
			p.conn, p.lastSent, p.user = nil, "", ""
			p.status = "no-discord"
			p.nextTry = now.Add(4 * time.Second)
		default:
		}
	}
	if !want {
		if p.conn != nil && p.lastSent != "null" {
			p.conn.write(opFrame, map[string]any{"cmd": "SET_ACTIVITY", "args": map[string]any{"pid": os.Getpid()}, "nonce": fmt.Sprint(now.UnixNano())})
			p.lastSent = "null"
			p.idleSince = now
		}
		// Let go of Discord after a while so your profile doesn't show a stale app.
		if p.conn != nil && now.Sub(p.idleSince) > 20*time.Second {
			p.disconnect()
		}
		if p.conn == nil {
			p.status = "idle"
		}
		return
	}
	if p.conn != nil && p.conn.clientID != p.clientID {
		p.disconnect()
	}
	if p.conn == nil {
		if now.Before(p.nextTry) || p.dialing {
			return
		}
		p.status, p.dialing = "connecting", true
		id := p.clientID
		p.mu.Unlock()
		c, name, err := dialDiscord(id)
		p.mu.Lock()
		p.dialing = false
		if err != nil {
			p.nextTry = time.Now().Add(5 * time.Second)
			if errors.Is(err, errNoDiscord) {
				p.status, p.lastErr = "no-discord", ""
			} else {
				p.status, p.lastErr = "error", err.Error()
			}
			return
		}
		p.conn, p.user, p.status, p.lastErr, p.lastSent = c, name, "connected", "", ""
		say("discord: connected as %s", name)
	}
	if p.activity == nil {
		return
	}
	b, _ := json.Marshal(p.activity)
	if string(b) == p.lastSent {
		return
	}
	if err := p.conn.write(opFrame, map[string]any{"cmd": "SET_ACTIVITY", "args": map[string]any{"pid": os.Getpid(), "activity": p.activity}, "nonce": fmt.Sprint(now.UnixNano())}); err != nil {
		p.disconnect()
		p.status = "no-discord"
		return
	}
	p.lastSent = string(b)
	p.status = "connected"
}

// Only Spotify's own pages (and Mxdify's browser extension) may talk to the helper.
func originAllowed(o string) bool {
	if o == "" {
		return true // not a browser page (local tools)
	}
	if strings.HasPrefix(o, "chrome-extension://") || strings.HasPrefix(o, "moz-extension://") {
		return true
	}
	if u, err := url.Parse(o); err == nil && u.Scheme == "https" && (u.Hostname() == "spotify.com" || strings.HasSuffix(u.Hostname(), ".spotify.com")) {
		return true
	}
	for _, extra := range strings.Split(os.Getenv("MXDIFY_PRESENCE_ORIGINS"), ",") {
		if extra = strings.TrimSpace(extra); extra != "" && extra == o {
			return true
		}
	}
	return false
}

func (p *presenceHelper) handler() http.Handler {
	mux := http.NewServeMux()
	guard := func(w http.ResponseWriter, r *http.Request) bool {
		// Block DNS-rebinding: the Host must be the loopback address itself.
		if h := r.Host; h != presenceAddr && h != "localhost:47851" {
			http.Error(w, "forbidden", http.StatusForbidden)
			return false
		}
		o := r.Header.Get("Origin")
		if !originAllowed(o) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return false
		}
		if o != "" {
			w.Header().Set("Access-Control-Allow-Origin", o)
			w.Header().Set("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Private-Network", "true")
		w.Header().Set("Cache-Control", "no-store")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return false
		}
		return true
	}
	mux.HandleFunc("/status", func(w http.ResponseWriter, r *http.Request) {
		if !guard(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(p.snapshot())
	})
	mux.HandleFunc("/audio", func(w http.ResponseWriter, r *http.Request) {
		if !guard(w, r) {
			return
		}
		serveAudio(w, r)
	})
	mux.HandleFunc("/presence", func(w http.ResponseWriter, r *http.Request) {
		if !guard(w, r) {
			return
		}
		if r.Method != http.MethodPost {
			http.Error(w, "POST only", http.StatusMethodNotAllowed)
			return
		}
		var req struct {
			ClientID string      `json:"clientId"`
			Activity *rpActivity `json:"activity"`
			TTL      int         `json:"ttl"`
		}
		if err := json.NewDecoder(io.LimitReader(r.Body, 16<<10)).Decode(&req); err != nil {
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		id := strings.TrimSpace(req.ClientID)
		if id != "" && (len(id) < 15 || len(id) > 22 || strings.Trim(id, "0123456789") != "") {
			http.Error(w, "the Application ID should be a long number", http.StatusBadRequest)
			return
		}
		ttl := req.TTL
		if ttl < 10 || ttl > 180 {
			ttl = 45
		}
		p.mu.Lock()
		if id != p.clientID {
			p.nextTry = time.Time{}
			p.lastErr = ""
		}
		p.clientID, p.activity, p.expires = id, sanitizeActivity(req.Activity), time.Now().Add(time.Duration(ttl)*time.Second)
		p.mu.Unlock()
		go p.step()
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(p.snapshot())
	})
	return mux
}

func cmdPresence(spotifyDir string) error {
	ln, err := net.Listen("tcp", presenceAddr)
	if err != nil {
		// Already running (started at login) — that's fine.
		if r, e := http.Get("http://" + presenceAddr + "/status"); e == nil {
			r.Body.Close()
			say("Discord helper is already running")
			return nil
		}
		return &exitErr{exitError, "port 47851 is busy: " + err.Error()}
	}
	p := &presenceHelper{status: "idle"}
	say("Mxdify Discord helper listening on %s", presenceAddr)
	go func() {
		t := time.NewTicker(time.Second)
		for range t.C {
			p.step()
		}
	}()
	srv := &http.Server{Handler: p.handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 10 * time.Second}
	go keepInstalled(spotifyDir) // put Mxdify back when a Spotify update removes it
	// App-file updates: check now and then, and hand over to the new helper once one is installed.
	restart := make(chan struct{}, 1)
	if updatesConfigured() {
		go func() {
			time.Sleep(2 * time.Minute)
			for {
				if _, err := selfUpdate(false); err != nil {
					say("update check failed: %v", err)
				}
				if iv := installedVersion(); iv != "" && newerVersion(iv, version) {
					say("Mxdify %s is installed — restarting the Discord helper", iv)
					restart <- struct{}{}
					ln.Close()
					return
				}
				time.Sleep(20 * time.Minute)
			}
		}()
	}
	err = srv.Serve(ln)
	select {
	case <-restart:
		p.mu.Lock()
		p.disconnect()
		p.mu.Unlock()
		time.Sleep(300 * time.Millisecond)
		exe := filepath.Join(installDir(), filepath.Base(os.Args[0]))
		if runtime.GOOS == "windows" && !strings.HasSuffix(strings.ToLower(exe), ".exe") {
			exe += ".exe"
		}
		return exec.Command(exe, os.Args[1:]...).Start()
	default:
		return err
	}
}
