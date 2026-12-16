//go:build windows

package cli

import (
	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

// freeConsole detaches the process from its console, since a tray started by up has none to show. The result is
// ignored: a tray started from a terminal keeps working either way.
func freeConsole() {
	windows.NewLazySystemDLL("kernel32.dll").NewProc("FreeConsole").Call()
}

// dpiAware makes the process per-monitor DPI aware (version 2), or system DPI aware where the system lacks that call.
// Failures are ignored: the tray works either way, with a blurrier icon.
func dpiAware() {
	user32 := windows.NewLazySystemDLL("user32.dll")
	proc := user32.NewProc("SetProcessDpiAwarenessContext")
	if proc.Find() == nil {
		// DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 is the handle value -4.
		if r, _, _ := proc.Call(^uintptr(3)); r != 0 {
			return
		}
	}
	user32.NewProc("SetProcessDPIAware").Call()
}

// lightTaskbar reports whether the taskbar is light. It follows SystemUsesLightTheme, the value that sets the taskbar's
// colour, and is true when the value cannot be read.
func lightTaskbar() bool {
	k, err := registry.OpenKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`, registry.QUERY_VALUE)
	if err != nil {
		return true
	}
	defer k.Close()
	v, _, err := k.GetIntegerValue("SystemUsesLightTheme")
	if err != nil {
		return true
	}
	return v == 1
}
