// Package tray holds the icons of the system tray.
package tray

import _ "embed"

// Linux is the icon of a Linux panel, 22 px.
//
//go:embed tray-22.png
var Linux []byte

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
