package main

import (
	"math"
	"testing"
	"time"
)

func feed(a *analyzer, gen func(s float64) float64, secs float64, start time.Time) (last audioFrame, beats int) {
	hop := a.rate / 60
	n := int(secs * float64(a.rate))
	buf := make([]float32, hop)
	for p := 0; p+hop <= n; p += hop {
		for i := range buf {
			buf[i] = float32(gen(float64(p+i) / float64(a.rate)))
		}
		a.push(buf)
		last = a.frame(start.Add(time.Duration(float64(p+hop) / float64(a.rate) * float64(time.Second))))
		if last.Beat {
			beats++
		}
	}
	return
}

func TestToneLandsInItsBand(t *testing.T) {
	for _, hz := range []float64{60, 440, 1000, 5000} {
		a := newAnalyzer(48000)
		f, _ := feed(a, func(s float64) float64 { return 0.5 * math.Sin(2*math.Pi*hz*s) }, 1.5, time.Unix(0, 0))
		best := 0
		for i := range f.Bands {
			if f.Bands[i] > f.Bands[best] {
				best = i
			}
		}
		lo, hi := a.edges[best], a.edges[best+1]
		if hz < lo*0.9 || hz > hi*1.1 {
			t.Errorf("%v Hz: loudest band %d covers %.0f..%.0f Hz", hz, best, lo, hi)
		}
		if f.Bands[best] < 0.8 {
			t.Errorf("%v Hz: peak band only %.2f", hz, f.Bands[best])
		}
		if f.Level <= 0 {
			t.Errorf("%v Hz: level %.2f", hz, f.Level)
		}
	}
}

func TestSilenceIsQuiet(t *testing.T) {
	a := newAnalyzer(48000)
	feed(a, func(s float64) float64 { return 0.5 * math.Sin(2*math.Pi*440*s) }, 1, time.Unix(0, 0))
	feed(a, func(float64) float64 { return 0 }, 0.3, time.Unix(1, 0)) // the cut itself is a real transient
	f, beats := feed(a, func(float64) float64 { return 0 }, 2, time.Unix(2, 0))
	for i, v := range f.Bands {
		if v > 0.02 {
			t.Fatalf("band %d still %.2f after 2 s of silence", i, v)
		}
	}
	if beats != 0 || f.Level != 0 {
		t.Fatalf("silence gave beats=%d level=%.2f", beats, f.Level)
	}
}

func TestKickBeatsAndTempo(t *testing.T) {
	a := newAnalyzer(48000)
	tone := newTestTone()
	start := time.Unix(0, 0)
	gen := func(s float64) float64 {
		beat := math.Mod(s, 0.5)
		return 0.9*math.Exp(-beat*18)*math.Sin(2*math.Pi*(50+90*math.Exp(-beat*30))*beat) + 0.1*math.Sin(2*math.Pi*330*s)
	}
	_ = tone
	f, beats := feed(a, gen, 10, start)
	if beats < 16 || beats > 22 { // 20 kicks in 10 s
		t.Errorf("found %d beats in 10 s of 120 BPM, want about 20", beats)
	}
	if f.BPM < 116 || f.BPM > 124 {
		t.Errorf("tempo %d, want about 120", f.BPM)
	}
}

func TestEncode(t *testing.T) {
	var f audioFrame
	f.Bands[0], f.Wave[0], f.Level, f.Beat = 1, -1, 0.5, true
	got := string(f.encode(42))
	if got[:16] != `{"t":42,"b":"ff0` || !contains(got, `"l":0.500,"k":1`) {
		t.Fatalf("unexpected frame %s", got)
	}
}

func contains(s, sub string) bool {
	for i := 0; i+len(sub) <= len(s); i++ {
		if s[i:i+len(sub)] == sub {
			return true
		}
	}
	return false
}

func TestBetaOrder(t *testing.T) {
	cases := []struct {
		a, b string
		want bool
	}{{"0.2.0", "2.8.1", true}, {"2.8.1", "0.2.0", false}, {"0.2.1", "0.2.0", true}, {"2.8.1", "2.7.0", true}, {"1.0.0", "0.9.9", true}}
	for _, c := range cases {
		if got := newerVersion(c.a, c.b); got != c.want {
			t.Errorf("newerVersion(%s, %s) = %v", c.a, c.b, got)
		}
	}
}

// The kick detector should flag a kick within a frame or two of it starting.
func TestKickIsQuick(t *testing.T) {
	a := newAnalyzer(48000)
	hop := 800 // one frame at 60 fps
	buf := make([]float32, hop)
	var late []float64
	start := time.Unix(0, 0)
	for p := 0; p < 48000*8; p += hop {
		for i := range buf {
			s := float64(p+i) / 48000
			beat := math.Mod(s, 0.5)
			buf[i] = float32(0.9*math.Exp(-beat*18)*math.Sin(2*math.Pi*(50+90*math.Exp(-beat*30))*beat) + 0.15*math.Sin(2*math.Pi*660*s))
		}
		a.push(buf)
		now := start.Add(time.Duration(float64(p+hop) / 48000 * float64(time.Second)))
		if f := a.frame(now); f.Beat && p > 48000 {
			since := math.Mod(float64(p+hop)/48000, 0.5)
			late = append(late, since)
			if f.Kick <= 0 {
				t.Fatalf("beat without a kick strength")
			}
		}
	}
	if len(late) < 12 {
		t.Fatalf("only %d beats in 7 s of 120 BPM", len(late))
	}
	for _, d := range late {
		if d > 0.045 {
			t.Fatalf("a beat came %.0f ms after the kick", d*1000)
		}
	}
}
