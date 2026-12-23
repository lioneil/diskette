package cli

import (
	"fmt"
	"io"
	"os"
	"strings"
)

// logoWidth is the width of the logo in columns.
const logoWidth = 34

// logoColors are the six rainbow colors of the logo, top to bottom.
var logoColors = [6][3]int{
	{0x4c, 0x99, 0x4f},
	{0xf9, 0xc3, 0x27},
	{0xe0, 0x7b, 0x29},
	{0xc5, 0x42, 0x4d},
	{0x82, 0x49, 0x83},
	{0x70, 0x53, 0x93},
}

// logoWord holds the word "diskette" in FIGlet's standard font, its rows taking the colors from the first to the last.
var logoWord = []string{
	`     _ _     _        _   _`,
	`  __| (_)___| | _____| |_| |_ ___`,
	` / _` + "`" + ` | / __| |/ / _ \ __| __/ _ \`,
	`| (_| | \__ \   <  __/ |_| ||  __/`,
	` \__,_|_|___/_|\_\___|\__|\__\___|`,
}

// logo draws the rainbow logo above the output of a command, on a terminal that takes color and is wide enough.
func (a *app) logo() {
	if a.json {
		return
	}
	if text := logoText(a.stdout); text != "" {
		_, _ = io.WriteString(a.stdout, text)
		a.badged = true
	}
}

// logoText is the rainbow logo and a blank line under it, or empty when w is not a terminal that takes color and is
// wide enough.
func logoText(w io.Writer) string {
	color, width := terminal(w)
	if !color || (width > 0 && width < logoWidth) {
		return ""
	}
	colorterm := os.Getenv("COLORTERM")
	truecolor := colorterm == "truecolor" || colorterm == "24bit"
	fg := func(c [3]int) string {
		if truecolor {
			return fmt.Sprintf("\x1b[38;2;%d;%d;%dm", c[0], c[1], c[2])
		}
		return fmt.Sprintf("\x1b[38;5;%dm", nearestXterm(c))
	}
	var b strings.Builder
	for r, word := range logoWord {
		b.WriteString(fg(logoColors[r*(len(logoColors)-1)/(len(logoWord)-1)]) + word + reset + "\n")
	}
	b.WriteString("\n")
	return b.String()
}

// nearestXterm returns the index in the 256-color palette closest to c, from the 6x6x6 cube and the 24 grays.
func nearestXterm(c [3]int) int {
	levels := [6]int{0, 95, 135, 175, 215, 255}
	abs := func(v int) int {
		if v < 0 {
			return -v
		}
		return v
	}
	sqDist := func(a, b [3]int) int {
		return (a[0]-b[0])*(a[0]-b[0]) + (a[1]-b[1])*(a[1]-b[1]) + (a[2]-b[2])*(a[2]-b[2])
	}
	near := func(v int) int {
		best := 0
		for i, l := range levels {
			if abs(v-l) < abs(v-levels[best]) {
				best = i
			}
		}
		return best
	}
	ri, gi, bi := near(c[0]), near(c[1]), near(c[2])
	cube := 16 + 36*ri + 6*gi + bi
	cubeDist := sqDist(c, [3]int{levels[ri], levels[gi], levels[bi]})
	best, bestDist := cube, cubeDist
	for i := 0; i < 24; i++ {
		g := 8 + 10*i
		if d := sqDist(c, [3]int{g, g, g}); d < bestDist {
			best, bestDist = 232+i, d
		}
	}
	return best
}
