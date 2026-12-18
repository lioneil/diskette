// Package app holds the app icon the tray's notifications show.
package app

import _ "embed"

// Icon is the Diskette app icon, 48 px.
//
//go:embed diskette-48.png
var Icon []byte
