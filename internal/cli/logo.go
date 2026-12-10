package cli

import (
	"fmt"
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
	truecolor := os.Getenv("COLORTERM") == "truecolor" || os.Getenv("COLORTERM") == "24bit"
	fg := func(c [3]int) string {
		if truecolor {
			return fmt.Sprintf("\x1b[38;2;%d;%d;%dm", c[0], c[1], c[2])
		}
		return fmt.Sprintf("\x1b[38;5;%dm", nearestXterm(c))
	}
	bg := func(c [3]int) string {
		if truecolor {
			return fmt.Sprintf("\x1b[48;2;%d;%d;%dm", c[0], c[1], c[2])
		}
		return fmt.Sprintf("\x1b[48;5;%dm", nearestXterm(c))
	}
	var b strings.Builder
	for r := 0; r < 6; r++ {
		if r >= 2 && r <= 4 {
			i := r - 2
			b.WriteString("│" + fg(logoStripes[2*i]) + bg(logoStripes[2*i+1]) + "▀▀▀▀▀" + reset + "│")
		} else {
			b.WriteString(logoFloppy[r])
		}
		b.WriteString(fg(logoStripes[r]) + logoWord[r] + reset + "\n")
	}
	fmt.Fprintln(a.stdout, strings.TrimSuffix(b.String(), "\n"))
	fmt.Fprintln(a.stdout)
	a.badged = true
}

// nearestXterm returns the index in the 256-color palette closest to c, from the 6x6x6 cube and the 24 grays.
func nearestXterm(c [3]int) int {
	levels := [6]int{0, 95, 135, 175, 215, 255}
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

func sqDist(a, b [3]int) int {
	return (a[0]-b[0])*(a[0]-b[0]) + (a[1]-b[1])*(a[1]-b[1]) + (a[2]-b[2])*(a[2]-b[2])
}

func abs(v int) int {
	if v < 0 {
		return -v
	}
	return v
}
