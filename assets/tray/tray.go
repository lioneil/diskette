// Package tray holds the icons of the system tray.
package tray

import _ "embed"

//go:embed tray-16.png
var linux16 []byte

//go:embed tray-22.png
var linux22 []byte

//go:embed tray-24.png
var linux24 []byte

//go:embed tray-32.png
var linux32 []byte

//go:embed tray-48.png
var linux48 []byte

// Linux holds the icon of a Linux panel at 16, 22, 24, 32 and 48 px, smallest first; the panel picks the size it shows.
var Linux = [][]byte{linux16, linux22, linux24, linux32, linux48}

// MacTemplate is the template icon of the macOS menu bar, 32 px for a Retina screen.
//
//go:embed trayTemplate@2x.png
var MacTemplate []byte

// WindowsLight is the icon for a light Windows taskbar.
//
//go:embed tray-light.ico
var WindowsLight []byte

// WindowsDark is the icon for a dark Windows taskbar.
//
//go:embed tray-dark.ico
var WindowsDark []byte
