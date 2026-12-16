//go:build !windows

package cli

// freeConsole does nothing: only Windows gives a program a console to leave.
func freeConsole() {}

// dpiAware does nothing: only Windows scales a program that does not declare it handles the screen scale itself.
func dpiAware() {}

// lightTaskbar is true: only Windows has a taskbar that is light or dark.
func lightTaskbar() bool { return true }
