// Package web holds the web board's front end, built into dist by npm run build.
package web

import "embed"

// Dist is the built front end. It holds only .gitkeep until make web has run, and the server then serves a page
// naming make web.
//
//go:embed all:dist
var Dist embed.FS
