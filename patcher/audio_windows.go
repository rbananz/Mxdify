//go:build windows

package main

// WASAPI loopback capture of the default playback device ("what your speakers play").
// Plain COM calls through each interface's method table, so no extra libraries are needed.
// Out-parameters live in the heap-allocated wasapi struct, never on the goroutine stack,
// because the Go stack can move while a pointer to it is held as a number.

import (
	"errors"
	"fmt"
	"runtime"
	"syscall"
	"unsafe"
)

var (
	ole32                = syscall.NewLazyDLL("ole32.dll")
	procCoInitializeEx   = ole32.NewProc("CoInitializeEx")
	procCoUninitialize   = ole32.NewProc("CoUninitialize")
	procCoCreateInstance = ole32.NewProc("CoCreateInstance")
	procCoTaskMemFree    = ole32.NewProc("CoTaskMemFree")
)

type comGUID struct {
	d1     uint32
	d2, d3 uint16
	d4     [8]byte
}

var (
	clsidMMDeviceEnumerator = comGUID{0xBCDE0395, 0xE52F, 0x467C, [8]byte{0x8E, 0x3D, 0xC4, 0x57, 0x92, 0x91, 0x69, 0x2E}}
	iidIMMDeviceEnumerator  = comGUID{0xA95664D2, 0x9614, 0x4F35, [8]byte{0xA7, 0x46, 0xDE, 0x8D, 0xB6, 0x36, 0x17, 0xE6}}
	iidIAudioClient         = comGUID{0x1CB9AD4C, 0xDBFA, 0x4C32, [8]byte{0xB1, 0x78, 0xC2, 0xF5, 0x68, 0xA7, 0x03, 0xB2}}
	iidIAudioCaptureClient  = comGUID{0xC8ADBD64, 0xE71E, 0x48A0, [8]byte{0xA4, 0xDE, 0x18, 0x5C, 0x39, 0x5C, 0xD3, 0x17}}
)

const (
	clsctxAll             = 0x17
	eRender               = 0
	eMultimedia           = 1
	audclntShareShared    = 0
	audclntStreamLoopback = 0x00020000
	audclntBufferSilent   = 0x2
	waveFormatPCM         = 1
	waveFormatFloat       = 3
	waveFormatExtensible  = 0xFFFE
	audclntEDeviceInvalid = 0x88890004
	rpcEChangedMode       = 0x80010106
)

// Method slots (IUnknown takes 0..2).
const (
	mEnumGetDefault = 4  // IMMDeviceEnumerator::GetDefaultAudioEndpoint
	mDevActivate    = 3  // IMMDevice::Activate
	mDevGetID       = 5  // IMMDevice::GetId
	mACInitialize   = 3  // IAudioClient::Initialize
	mACGetMixFormat = 8  // IAudioClient::GetMixFormat
	mACStart        = 10 // IAudioClient::Start
	mACStop         = 11 // IAudioClient::Stop
	mACGetService   = 14 // IAudioClient::GetService
	mCCGetBuffer    = 3  // IAudioCaptureClient::GetBuffer
	mCCRelease      = 4  // IAudioCaptureClient::ReleaseBuffer
	mCCNextPacket   = 5  // IAudioCaptureClient::GetNextPacketSize
)

func comCall(obj uintptr, slot int, args ...uintptr) uint32 {
	vtbl := *(*uintptr)(unsafe.Pointer(obj))
	fn := *(*uintptr)(unsafe.Pointer(vtbl + uintptr(slot)*unsafe.Sizeof(uintptr(0))))
	r, _, _ := syscall.SyscallN(fn, append([]uintptr{obj}, args...)...)
	return uint32(r)
}

func comRelease(obj uintptr) {
	if obj != 0 {
		comCall(obj, 2)
	}
}

func failed(hr uint32) bool { return int32(hr) < 0 }

type wasapi struct {
	enum, dev, client, capt uintptr
	// out-parameters (heap)
	pfx                   uintptr
	idPtr                 uintptr
	data                  uintptr
	frames, flags, packet uint32
	devPos, qpcPos        uint64
	other                 uintptr

	rate, ch, bits int
	isFloat        bool
	devID          string
	comInit        bool
}

func audioSupported() bool { return true }

func openCapture() (audioCapture, error) {
	runtime.LockOSThread() // COM objects belong to the thread that made them; Close unlocks
	w := &wasapi{}
	hr, _, _ := procCoInitializeEx.Call(0, 0) // multithreaded
	if failed(uint32(hr)) && uint32(hr) != rpcEChangedMode {
		runtime.UnlockOSThread()
		return nil, fmt.Errorf("couldn't start Windows audio (0x%08X)", uint32(hr))
	}
	w.comInit = !failed(uint32(hr))
	if err := w.open(); err != nil {
		w.Close()
		return nil, err
	}
	return w, nil
}

func (w *wasapi) open() error {
	hr, _, _ := procCoCreateInstance.Call(uintptr(unsafe.Pointer(&clsidMMDeviceEnumerator)), 0, clsctxAll,
		uintptr(unsafe.Pointer(&iidIMMDeviceEnumerator)), uintptr(unsafe.Pointer(&w.enum)))
	if failed(uint32(hr)) {
		return fmt.Errorf("couldn't open the list of sound devices (0x%08X)", uint32(hr))
	}
	if r := comCall(w.enum, mEnumGetDefault, eRender, eMultimedia, uintptr(unsafe.Pointer(&w.dev))); failed(r) {
		return errors.New("no speakers or headphones are set as the default playback device")
	}
	w.devID = w.readID(w.dev)
	if r := comCall(w.dev, mDevActivate, uintptr(unsafe.Pointer(&iidIAudioClient)), clsctxAll, 0, uintptr(unsafe.Pointer(&w.client))); failed(r) {
		return fmt.Errorf("couldn't open the playback device (0x%08X)", r)
	}
	if r := comCall(w.client, mACGetMixFormat, uintptr(unsafe.Pointer(&w.pfx))); failed(r) {
		return fmt.Errorf("couldn't read the playback format (0x%08X)", r)
	}
	// WAVEFORMATEX: tag@0 channels@2 rate@4 bits@14; extensible subformat GUID@24 (first field: 1 = PCM, 3 = float)
	base := w.pfx
	tag := *(*uint16)(unsafe.Pointer(base))
	w.ch = int(*(*uint16)(unsafe.Pointer(base + 2)))
	w.rate = int(*(*uint32)(unsafe.Pointer(base + 4)))
	w.bits = int(*(*uint16)(unsafe.Pointer(base + 14)))
	switch tag {
	case waveFormatFloat:
		w.isFloat = true
	case waveFormatPCM:
	case waveFormatExtensible:
		w.isFloat = *(*uint32)(unsafe.Pointer(base + 24)) == waveFormatFloat
	default:
		return fmt.Errorf("unsupported playback format %d", tag)
	}
	if w.ch < 1 || w.rate < 8000 || !(w.isFloat && w.bits == 32 || !w.isFloat && (w.bits == 16 || w.bits == 24 || w.bits == 32)) {
		return fmt.Errorf("unsupported playback format (%d ch, %d bit)", w.ch, w.bits)
	}
	// 200 ms shared-mode buffer in 100 ns units.
	r := comCall(w.client, mACInitialize, audclntShareShared, audclntStreamLoopback, uintptr(2_000_000), 0, w.pfx, 0)
	procCoTaskMemFree.Call(w.pfx)
	w.pfx = 0
	if failed(r) {
		return fmt.Errorf("Windows refused to share the playback sound (0x%08X)", r)
	}
	if r := comCall(w.client, mACGetService, uintptr(unsafe.Pointer(&iidIAudioCaptureClient)), uintptr(unsafe.Pointer(&w.capt))); failed(r) {
		return fmt.Errorf("couldn't start the capture (0x%08X)", r)
	}
	if r := comCall(w.client, mACStart); failed(r) {
		return fmt.Errorf("couldn't start the capture (0x%08X)", r)
	}
	return nil
}

func (w *wasapi) readID(dev uintptr) string {
	w.idPtr = 0
	if failed(comCall(dev, mDevGetID, uintptr(unsafe.Pointer(&w.idPtr)))) || w.idPtr == 0 {
		return ""
	}
	var u []uint16
	for p := w.idPtr; ; p += 2 {
		c := *(*uint16)(unsafe.Pointer(p))
		if c == 0 || len(u) > 512 {
			break
		}
		u = append(u, c)
	}
	procCoTaskMemFree.Call(w.idPtr)
	w.idPtr = 0
	return syscall.UTF16ToString(u)
}

func (w *wasapi) Rate() int    { return w.rate }
func (w *wasapi) Name() string { return "Your speakers or headphones" }

func (w *wasapi) Read(dst []float32) (int, error) {
	n := 0
	for {
		if r := comCall(w.capt, mCCNextPacket, uintptr(unsafe.Pointer(&w.packet))); failed(r) {
			if r == audclntEDeviceInvalid {
				return n, errors.New("the playback device changed")
			}
			return n, fmt.Errorf("capture stopped (0x%08X)", r)
		}
		if w.packet == 0 {
			return n, nil
		}
		if r := comCall(w.capt, mCCGetBuffer, uintptr(unsafe.Pointer(&w.data)), uintptr(unsafe.Pointer(&w.frames)),
			uintptr(unsafe.Pointer(&w.flags)), uintptr(unsafe.Pointer(&w.devPos)), uintptr(unsafe.Pointer(&w.qpcPos))); failed(r) {
			return n, fmt.Errorf("capture stopped (0x%08X)", r)
		}
		frames := int(w.frames)
		bps := w.bits / 8
		stride := bps * w.ch
		for i := 0; i < frames && n < len(dst); i++ {
			if w.flags&audclntBufferSilent != 0 || w.data == 0 {
				dst[n] = 0
				n++
				continue
			}
			var sum float32
			for c := 0; c < w.ch; c++ {
				p := w.data + uintptr(i*stride+c*bps)
				switch {
				case w.isFloat:
					sum += *(*float32)(unsafe.Pointer(p))
				case w.bits == 16:
					sum += float32(*(*int16)(unsafe.Pointer(p))) / 32768
				case w.bits == 24:
					b := (*[3]byte)(unsafe.Pointer(p))
					v := int32(uint32(b[0])<<8|uint32(b[1])<<16|uint32(b[2])<<24) >> 8
					sum += float32(v) / 8388608
				default:
					sum += float32(*(*int32)(unsafe.Pointer(p))) / 2147483648
				}
			}
			dst[n] = sum / float32(w.ch)
			n++
		}
		comCall(w.capt, mCCRelease, uintptr(w.frames))
		if n >= len(dst) {
			return n, nil
		}
	}
}

// Changed reports whether Windows now uses a different default playback device.
func (w *wasapi) Changed() bool {
	if w.enum == 0 {
		return false
	}
	w.other = 0
	if failed(comCall(w.enum, mEnumGetDefault, eRender, eMultimedia, uintptr(unsafe.Pointer(&w.other)))) {
		return false
	}
	id := w.readID(w.other)
	comRelease(w.other)
	w.other = 0
	return id != "" && id != w.devID
}

func (w *wasapi) Close() {
	if w.client != 0 {
		comCall(w.client, mACStop)
	}
	comRelease(w.capt)
	comRelease(w.client)
	comRelease(w.dev)
	comRelease(w.enum)
	w.capt, w.client, w.dev, w.enum = 0, 0, 0, 0
	if w.pfx != 0 {
		procCoTaskMemFree.Call(w.pfx)
		w.pfx = 0
	}
	if w.comInit {
		procCoUninitialize.Call()
		w.comInit = false
	}
	runtime.UnlockOSThread()
}
