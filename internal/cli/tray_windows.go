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
