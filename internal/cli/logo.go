package cli

import (
	"fmt"
	"io"
	"os"
	"strings"
)

// logoWidth is the width of the logo in columns.
const logoWidth = 48

// logoStripes are the six stripes of the floppy label, top to bottom.
var logoStripes = [6][3]int{
	{0x4c, 0x99, 0x4f},
	{0xf9, 0xc3, 0x27},
	{0xe0, 0x7b, 0x29},
	{0xc5, 0x42, 0x4d},
	{0x82, 0x49, 0x83},
	{0x70, 0x53, 0x93},
}

// logoWord holds the word "diskette" on each row, after the floppy.
var logoWord = [6]string{
	"      █ █       █            █   █",
	"      █         █            █   █",
	"   ████ █  ████ █  █   ███  ███ ███  ███",
	"  █   █ █ █     ███   █████  █   █  █████",
	"  █   █ █     █ █ █   █      █   █  █",
	"   ████ █ ████  █  █   ████   █   █  ████",
}

// logoFloppy holds the floppy outline on the rows that have no label.
var logoFloppy = map[int]string{0: "┌─▄▄──┐", 1: "│ ▀▀  │", 5: "└─────┘"}

// logo draws the rainbow logo above the output of a command, on a terminal that takes color and is wide enough.
func (a *app) logo() {
	if a.json {
		return
	}
	color, width := terminal(a.stdout)
	if !color || (width > 0 && width < logoWidth) {
		return
	}
	colorterm := os.Getenv("COLORTERM")
	truecolor := colorterm == "truecolor" || colorterm == "24bit"
	code := func(base int, c [3]int) string {
		if truecolor {
			return fmt.Sprintf("\x1b[%d;2;%d;%d;%dm", base, c[0], c[1], c[2])
		}
		return fmt.Sprintf("\x1b[%d;5;%dm", base, nearestXterm(c))
	}
	fg := func(c [3]int) string { return code(38, c) }
	bg := func(c [3]int) string { return code(48, c) }
	var b strings.Builder
	for r, word := range logoWord {
		outline, ok := logoFloppy[r]
		if !ok {
			outline = "│" + fg(logoStripes[2*(r-2)]) + bg(logoStripes[2*(r-2)+1]) + "▀▀▀▀▀" + reset + "│"
		}
		b.WriteString(outline + fg(logoStripes[r]) + word + reset + "\n")
	}
	b.WriteString("\n")
	_, _ = io.WriteString(a.stdout, b.String())
	a.badged = true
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
