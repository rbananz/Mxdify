package main

// Music visualizer audio ("what your speakers are playing", analysed on this computer).
//
// Spotify plays music natively, so the page inside Spotify can't hear it. While a visualizer is
// on screen, Mxdify asks this helper for /audio. Only then does the helper open a loopback
// capture of the default output device (Windows) or its monitor source (Linux), turn each
// slice of sound into 64 frequency bands, a short waveform, a loudness level and a beat flag,
// and stream those numbers to Mxdify over 127.0.0.1. No sound is recorded, stored or sent
// anywhere; capture stops a few seconds after the last visualizer closes.

import (
	"encoding/hex"
	"fmt"
	"math"
	"math/cmplx"
	"net/http"
	"os"
	"sort"
	"strconv"
	"sync"
	"time"
)

// audioCapture is one open capture session. Read returns whatever mono samples arrived since the
// last call (possibly none) without blocking for long.
type audioCapture interface {
	Rate() int
	Name() string
	Read(dst []float32) (int, error)
	Changed() bool // the default output device changed: reopen
	Close()
}

/* ---------------- analysis ---------------- */

const (
	fftSize   = 4096 // ~85 ms at 48 kHz: 11.7 Hz steps, fine enough for bass notes
	numBands  = 64
	waveLen   = 128
	bandLowHz = 32.0
	bandHiHz  = 16000.0
)

type audioFrame struct {
	Bands [numBands]float64 // 0..1, smoothed
	Wave  [waveLen]float64  // -1..1
	Level float64           // 0..1
	Beat  bool
	Kick  float64 // how hard the beat hit, 0..1 (only on beat frames)
	BPM   int
}

type analyzer struct {
	rate    int
	ring    []float64 // last fftSize samples, oldest first
	window  []float64
	edges   [numBands + 1]float64 // band edges in Hz
	smooth  [numBands]float64
	prevRaw [numBands]float64
	ref     float64 // adaptive loudest band, dB
	levRef  float64
	flux    []float64
	lastBt  time.Time
	beats   []time.Time
	tilt    [numBands]float64
	// Kick detector: a 2nd-order low-pass (~140 Hz) run on every sample, so a kick drum is
	// seen within ~20 ms instead of being smeared across the 85 ms analysis window.
	lp                      [4]float64 // biquad state x1 x2 y1 y2
	lb0, lb1, lb2, la1, la2 float64
	low                     []float64 // newest low-passed samples
	eSlow, ePrev            float64
}

func newAnalyzer(rate int) *analyzer {
	a := &analyzer{rate: rate, ring: make([]float64, fftSize), window: make([]float64, fftSize), ref: -40, levRef: -30}
	for i := range a.window {
		a.window[i] = 0.5 - 0.5*math.Cos(2*math.Pi*float64(i)/float64(fftSize-1))
	}
	for i := 0; i <= numBands; i++ {
		a.edges[i] = bandLowHz * math.Pow(bandHiHz/bandLowHz, float64(i)/numBands)
	}
	for i := 0; i < numBands; i++ {
		c := math.Sqrt(a.edges[i] * a.edges[i+1])
		a.tilt[i] = 3 * math.Log2(c/1000) // +3 dB per octave: music is bass-heavy, this keeps the highs visible
	}
	// Butterworth low-pass at 140 Hz (RBJ cookbook, Q = 0.707)
	w0 := 2 * math.Pi * 140 / float64(rate)
	al := math.Sin(w0) / (2 * 0.7071)
	cs := math.Cos(w0)
	a0 := 1 + al
	a.lb0, a.lb1, a.lb2 = (1-cs)/2/a0, (1-cs)/a0, (1-cs)/2/a0
	a.la1, a.la2 = -2*cs/a0, (1-al)/a0
	a.low = make([]float64, 0, 4096)
	return a
}

// push appends new samples to the ring buffer (and runs them through the kick low-pass).
func (a *analyzer) push(s []float32) {
	for _, v := range s {
		x := float64(v)
		y := a.lb0*x + a.lb1*a.lp[0] + a.lb2*a.lp[1] - a.la1*a.lp[2] - a.la2*a.lp[3]
		a.lp[1], a.lp[0], a.lp[3], a.lp[2] = a.lp[0], x, a.lp[2], y
		a.low = append(a.low, y)
	}
	if len(a.low) > 2048 {
		a.low = append(a.low[:0], a.low[len(a.low)-1024:]...)
	}
	n := len(s)
	if n >= fftSize {
		for i := 0; i < fftSize; i++ {
			a.ring[i] = float64(s[n-fftSize+i])
		}
		return
	}
	copy(a.ring, a.ring[n:])
	for i, v := range s {
		a.ring[fftSize-n+i] = float64(v)
	}
}

func fft(x []complex128) {
	n := len(x)
	for i, j := 1, 0; i < n; i++ {
		bit := n >> 1
		for ; j&bit != 0; bit >>= 1 {
			j ^= bit
		}
		j ^= bit
		if i < j {
			x[i], x[j] = x[j], x[i]
		}
	}
	for size := 2; size <= n; size <<= 1 {
		w := cmplx.Exp(complex(0, -2*math.Pi/float64(size)))
		for start := 0; start < n; start += size {
			wk := complex(1, 0)
			for k := 0; k < size/2; k++ {
				u, v := x[start+k], x[start+k+size/2]*wk
				x[start+k], x[start+k+size/2] = u+v, u-v
				wk *= w
			}
		}
	}
}

func db(v float64) float64 { return 20 * math.Log10(v+1e-9) }

// frame analyses the newest fftSize samples. now is passed in so tests can control time.
func (a *analyzer) frame(now time.Time) audioFrame {
	var f audioFrame
	buf := make([]complex128, fftSize)
	var sum float64
	for i, v := range a.ring {
		buf[i] = complex(v*a.window[i], 0)
		if i >= fftSize-1024 {
			sum += v * v
		}
	}
	fft(buf)
	half := fftSize / 2
	mag := make([]float64, half)
	for k := range mag {
		mag[k] = cmplx.Abs(buf[k]) / (fftSize / 4) // a full-scale sine reads 1.0 (0 dB)
	}
	binHz := float64(a.rate) / fftSize
	at := func(hz float64) float64 { // magnitude at a frequency, interpolated between bins
		p := hz / binHz
		i := int(p)
		if i >= half-1 {
			return mag[half-1]
		}
		fr := p - float64(i)
		return mag[i]*(1-fr) + mag[i+1]*fr
	}
	raw := [numBands]float64{}
	loud := -200.0
	for b := 0; b < numBands; b++ {
		lo, hi := a.edges[b], a.edges[b+1]
		k0, k1 := int(math.Ceil(lo/binHz)), int(math.Floor(hi/binHz))
		var m float64
		if k1 > k0 && k0 < half { // two or more bins: take the loudest
			if k1 >= half {
				k1 = half - 1
			}
			for k := k0; k <= k1; k++ { // loudest bin in the band: peaks read clearly
				if mag[k] > m {
					m = mag[k]
				}
			}
		} else { // narrow low bands: read the spectrum at the band's centre
			m = at(math.Sqrt(lo * hi))
		}
		raw[b] = db(m) + a.tilt[b]
		if raw[b] > loud {
			loud = raw[b]
		}
	}
	// Automatic gain: follow the loudest band up quickly and down over a few seconds.
	if loud > a.ref {
		a.ref = loud
	} else {
		a.ref += (loud - a.ref) * 0.004
	}
	if a.ref < -70 {
		a.ref = -70
	}
	const span = 50.0
	silent := loud < -78
	var flux float64
	for b := 0; b < numBands; b++ {
		v := (raw[b] - (a.ref - span)) / span
		if silent || v < 0 {
			v = 0
		} else if v > 1 {
			v = 1
		}
		if b < 12 { // kick range (below ~150 Hz)
			if d := v - a.prevRaw[b]; d > 0 {
				flux += d
			}
		}
		a.prevRaw[b] = v
		if v > a.smooth[b] {
			a.smooth[b] += (v - a.smooth[b]) * 0.65
		} else {
			a.smooth[b] += (v - a.smooth[b]) * 0.18
		}
		f.Bands[b] = a.smooth[b]
	}
	// Loudness of the newest 1024 samples (~21 ms).
	rms := math.Sqrt(sum / 1024)
	ld := db(rms)
	if ld > a.levRef {
		a.levRef = ld
	} else {
		a.levRef += (ld - a.levRef) * 0.004
	}
	if a.levRef < -60 {
		a.levRef = -60
	}
	if rms > 1e-5 {
		f.Level = math.Max(0, math.Min(1, (ld-(a.levRef-36))/36))
	}
	// Beat: a jump in the kick range well above its recent average.
	a.flux = append(a.flux, flux)
	if len(a.flux) > 45 {
		a.flux = a.flux[1:]
	}
	var mean, sd float64
	for _, v := range a.flux {
		mean += v
	}
	mean /= float64(len(a.flux))
	for _, v := range a.flux {
		sd += (v - mean) * (v - mean)
	}
	sd = math.Sqrt(sd / float64(len(a.flux)))
	// Kick: bass energy over the newest ~20 ms, compared with its slow average.
	win := a.rate / 48
	if win > len(a.low) {
		win = len(a.low)
	}
	var e float64
	for _, y := range a.low[len(a.low)-win:] {
		e += y * y
	}
	if win > 0 {
		e /= float64(win)
	}
	ratio := e / (a.eSlow + 1e-9)
	kick := !silent && e > 2e-5 && ratio > 1.7 && e > a.ePrev*1.08 && now.Sub(a.lastBt) > 200*time.Millisecond
	a.eSlow += (e - a.eSlow) * 0.03
	a.ePrev = e
	fluxBeat := !silent && len(a.flux) > 8 && flux > mean+1.4*sd && flux > 0.35 && now.Sub(a.lastBt) > 260*time.Millisecond
	if kick || fluxBeat {
		if kick {
			f.Kick = math.Min(1, 0.45+(ratio-1.7)/4)
		} else {
			f.Kick = 0.5
		}
		f.Beat = true
		a.lastBt = now
		a.beats = append(a.beats, now)
		if len(a.beats) > 17 {
			a.beats = a.beats[1:]
		}
	}
	f.BPM = a.bpm(now)
	// Waveform: the newest 1024 samples, every 8th, scaled to the recent peak.
	peak := 1e-4
	for _, v := range a.ring[fftSize-1024:] {
		if v := math.Abs(v); v > peak {
			peak = v
		}
	}
	for i := 0; i < waveLen; i++ {
		f.Wave[i] = a.ring[fftSize-1024+i*8] / peak
	}
	if silent {
		f.Wave = [waveLen]float64{}
	}
	return f
}

// bpm: median beat spacing, folded into 70..180, once there are enough steady beats.
func (a *analyzer) bpm(now time.Time) int {
	if len(a.beats) < 8 || now.Sub(a.beats[len(a.beats)-1]) > 3*time.Second {
		return 0
	}
	var gaps []float64
	for i := 1; i < len(a.beats); i++ {
		gaps = append(gaps, a.beats[i].Sub(a.beats[i-1]).Seconds())
	}
	sort.Float64s(gaps)
	g := gaps[len(gaps)/2]
	if g <= 0 {
		return 0
	}
	b := 60 / g
	for b < 70 {
		b *= 2
	}
	for b > 180 {
		b /= 2
	}
	return int(math.Round(b))
}

// encode turns a frame into one compact JSON line.
func (f *audioFrame) encode(t int64) []byte {
	bb := make([]byte, numBands)
	for i, v := range f.Bands {
		bb[i] = byte(math.Round(v * 255))
	}
	wb := make([]byte, waveLen)
	for i, v := range f.Wave {
		wb[i] = byte(math.Round(128 + math.Max(-1, math.Min(1, v))*127))
	}
	k := 0
	if f.Beat {
		k = 1
	}
	return []byte(fmt.Sprintf(`{"t":%d,"b":"%s","w":"%s","l":%s,"k":%d,"p":%s,"bpm":%d}`+"\n",
		t, hex.EncodeToString(bb), hex.EncodeToString(wb), strconv.FormatFloat(f.Level, 'f', 3, 64), k, strconv.FormatFloat(f.Kick, 'f', 2, 64), f.BPM))
}

/* ---------------- capture hub: runs only while someone is listening ---------------- */

type audioHub struct {
	mu      sync.Mutex
	subs    map[chan []byte]struct{}
	running bool
	state   string // idle | listening | error | unsupported
	source  string
	err     string
	idleAt  time.Time
}

var audio = &audioHub{subs: map[chan []byte]struct{}{}, state: "idle"}

// audioAvailable: this system can capture, or the test signal is on.
func audioAvailable() bool { return audioSupported() || os.Getenv("MXDIFY_AUDIO_TEST") != "" }

func (h *audioHub) status() map[string]any {
	h.mu.Lock()
	defer h.mu.Unlock()
	st := h.state
	if !audioAvailable() {
		st = "unsupported"
	}
	return map[string]any{"supported": audioAvailable(), "state": st, "source": h.source, "error": h.err, "listeners": len(h.subs)}
}

func (h *audioHub) subscribe() (chan []byte, func()) {
	ch := make(chan []byte, 4)
	h.mu.Lock()
	h.subs[ch] = struct{}{}
	if !h.running {
		h.running = true
		go h.run()
	}
	h.mu.Unlock()
	return ch, func() {
		h.mu.Lock()
		delete(h.subs, ch)
		if len(h.subs) == 0 {
			h.idleAt = time.Now()
		}
		h.mu.Unlock()
	}
}

func (h *audioHub) broadcast(line []byte) {
	h.mu.Lock()
	for ch := range h.subs {
		select {
		case ch <- line:
		default: // a slow listener skips a frame rather than holding everyone up
		}
	}
	h.mu.Unlock()
}

func (h *audioHub) set(state, source, err string) {
	h.mu.Lock()
	h.state, h.source, h.err = state, source, err
	h.mu.Unlock()
}

// shouldStop: nobody has listened for 3 seconds.
func (h *audioHub) shouldStop() bool {
	h.mu.Lock()
	defer h.mu.Unlock()
	if len(h.subs) == 0 && time.Since(h.idleAt) > 3*time.Second {
		h.running = false
		h.state = "idle"
		return true
	}
	return false
}

func (h *audioHub) run() {
	if !audioAvailable() {
		for !h.shouldStop() { // keep answering with silent frames so the page can say why
			h.set("unsupported", "", "")
			time.Sleep(500 * time.Millisecond)
		}
		return
	}
	for {
		if h.shouldStop() {
			return
		}
		var c audioCapture
		var err error
		if os.Getenv("MXDIFY_AUDIO_TEST") != "" {
			c = newTestTone()
		} else {
			c, err = openCapture()
		}
		if err != nil {
			say("visualizer audio: %v", err)
			h.set("error", "", err.Error())
			time.Sleep(3 * time.Second)
			continue
		}
		h.set("listening", c.Name(), "")
		err = h.pump(c)
		c.Close()
		if err != nil {
			say("visualizer audio stopped: %v", err)
			h.set("error", "", err.Error())
			time.Sleep(time.Second)
		}
	}
}

// pump reads samples and sends about 60 frames a second until nobody listens or capture fails.
func (h *audioHub) pump(c audioCapture) error {
	a := newAnalyzer(c.Rate())
	buf := make([]float32, c.Rate()) // up to 1 s per read
	tick := time.NewTicker(time.Second / 60)
	defer tick.Stop()
	start, lastData, lastCheck := time.Now(), time.Now(), time.Now()
	for range tick.C {
		if h.shouldStop() {
			return nil
		}
		n, err := c.Read(buf)
		if err != nil {
			return err
		}
		now := time.Now()
		if n > 0 {
			a.push(buf[:n])
			lastData = now
		} else if now.Sub(lastData) > 120*time.Millisecond {
			// Nothing is playing (loopback sends no packets): fade to silence.
			a.push(make([]float32, c.Rate()/60))
		}
		if now.Sub(lastCheck) > 2*time.Second {
			lastCheck = now
			if c.Changed() {
				return nil // reopen on the new default device
			}
		}
		f := a.frame(now)
		h.broadcast(f.encode(now.Sub(start).Milliseconds()))
	}
	return nil
}

// serveAudio streams frames as JSON lines for as long as the page keeps the request open.
func serveAudio(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/x-ndjson")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	rc := http.NewResponseController(w)
	ch, done := audio.subscribe()
	defer done()
	w.WriteHeader(http.StatusOK)
	st := audio.status()
	hello := fmt.Sprintf(`{"hello":1,"supported":%t,"state":%q,"source":%q}`+"\n", st["supported"], st["state"], st["source"])
	w.Write([]byte(hello))
	rc.Flush()
	keep := time.NewTicker(time.Second)
	defer keep.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case line := <-ch:
			rc.SetWriteDeadline(time.Now().Add(5 * time.Second))
			if _, err := w.Write(line); err != nil {
				return
			}
			rc.Flush()
		case <-keep.C: // tell the page the state even when no frames flow (unsupported, error)
			s := audio.status()
			if s["state"] != "listening" {
				rc.SetWriteDeadline(time.Now().Add(5 * time.Second))
				if _, err := fmt.Fprintf(w, `{"state":%q,"error":%q}`+"\n", s["state"], s["error"]); err != nil {
					return
				}
				rc.Flush()
			}
		}
	}
}

/* ---------------- test signal (MXDIFY_AUDIO_TEST=1): a 120 BPM groove for tests and screenshots ---------------- */

type testTone struct {
	rate  int
	pos   int
	start time.Time
	noise uint32
}

func newTestTone() *testTone      { return &testTone{rate: 48000, start: time.Now(), noise: 22222} }
func (t *testTone) Rate() int     { return t.rate }
func (t *testTone) Name() string  { return "Test signal" }
func (t *testTone) Changed() bool { return false }
func (t *testTone) Close()        {}
func (t *testTone) Read(dst []float32) (int, error) {
	want := int(time.Since(t.start).Seconds()*float64(t.rate)) - t.pos
	if want > len(dst) {
		want = len(dst)
	}
	chords := [][]float64{{220, 277.2, 329.6}, {196, 246.9, 293.7}, {174.6, 220, 261.6}, {196, 246.9, 329.6}}
	for i := 0; i < want; i++ {
		s := float64(t.pos+i) / float64(t.rate)
		beat := math.Mod(s, 0.5) // 120 BPM
		bar := int(s/2) % 4
		v := 0.0
		// kick: a falling sine with a fast decay
		v += 0.9 * math.Exp(-beat*18) * math.Sin(2*math.Pi*(50+90*math.Exp(-beat*30))*beat)
		// hi-hat on the off-beat
		t.noise = t.noise*1664525 + 1013904223
		if off := math.Mod(s+0.25, 0.5); off < 0.05 {
			v += 0.18 * math.Exp(-off*90) * (float64(t.noise)/math.MaxUint32*2 - 1)
		}
		// bass and chord pad
		root := chords[bar][0] / 4
		v += 0.25 * math.Sin(2*math.Pi*root*s)
		for _, hz := range chords[bar] {
			v += 0.06 * math.Sin(2*math.Pi*hz*s) * (0.6 + 0.4*math.Sin(2*math.Pi*0.25*s))
		}
		v += 0.04 * math.Sin(2*math.Pi*chords[bar][2]*4*s) * math.Exp(-math.Mod(s, 0.25)*8) // arpeggio sparkle
		dst[i] = float32(v * 0.6)
	}
	t.pos += want
	return want, nil
}
