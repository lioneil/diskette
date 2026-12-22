package cli

import (
	"io"
	"os"
	"regexp"
	"strings"

	"golang.org/x/term"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
)

// The codes are the terminal's own 16 colors, bold and dim, so the user's theme sets the shades.
const (
	bold    = "\x1b[1m"
	dim     = "\x1b[2m"
	red     = "\x1b[31m"
	green   = "\x1b[32m"
	yellow  = "\x1b[33m"
	magenta = "\x1b[35m"
	cyan    = "\x1b[36m"
	reset   = "\x1b[0m"

	infoBadge  = "\x1b[97;44;1m"
	warnBadge  = "\x1b[30;43;1m"
	errorBadge = "\x1b[97;41;1m"
)

// terminal reports whether w takes color and its width: false and 0 unless w is a terminal and NO_COLOR is unset or
// empty.
func terminal(w io.Writer) (bool, int) {
	f, ok := w.(*os.File)
	if !ok || os.Getenv("NO_COLOR") != "" || !term.IsTerminal(int(f.Fd())) {
		return false, 0
	}
	width, _, err := term.GetSize(int(f.Fd()))
	if err != nil {
		return true, 0
	}
	return true, width
}

// isTerminal reports whether stream, a reader or a writer, is a terminal, whatever NO_COLOR says.
func isTerminal(stream any) bool {
	f, ok := stream.(*os.File)
	return ok && term.IsTerminal(int(f.Fd()))
}

// painter colors text for one stream, or returns it unchanged when the stream takes no color.
type painter bool

// paintFor returns the painter for w.
func paintFor(w io.Writer) painter {
	color, _ := terminal(w)
	return painter(color)
}

// paint returns s in style, or s unchanged when p is false, or style or s is empty.
func (p painter) paint(style, s string) string {
	if !p || style == "" || s == "" {
		return s
	}
	return style + s + reset
}

// columnStyle returns the style of a status. A project names its own columns, so the style follows the column's place:
// hidden and first are dim, resolved is green, and the others take yellow, cyan and magenta in turn.
func columnStyle(cfg *config.Config, column string) string {
	turns := []string{yellow, cyan, magenta}
	turn := 0
	for i, name := range cfg.Workflow.Columns {
		style := ""
		switch {
		case cfg.IsHidden(name):
			style = dim
		case cfg.IsResolved(name):
			style = green
		case i == 0:
			style = dim
		default:
			style = turns[turn%len(turns)]
			turn++
		}
		if name == column {
			return style
		}
	}
	return ""
}

// priorityStyle returns the style of a priority, or "" for plain.
func priorityStyle(priority string) string {
	switch domain.Rank(priority) {
	case 1:
		return red
	case 2:
		return yellow
	case 4, 5:
		return dim
	}
	return ""
}

// sprintStyle returns the style of a sprint's state, or "" for plain.
func sprintStyle(state string) string {
	switch state {
	case "active":
		return green
	case "planned":
		return yellow
	case "closed":
		return dim
	}
	return ""
}

var (
	usageCommand = regexp.MustCompile(`^  (\S+)(.*)$`)
	usageFlag    = regexp.MustCompile(`^  (?:(-\S), |    )(--[^ ]+)( [^ ]+)?(.*)$`)
	usageDefault = regexp.MustCompile(`\(default:? [^)]*\)`)
)

// usage colors cobra's usage text line by line: the headings, the command and flag names, and the flags' value types
// and defaults. It changes no character of the text.
func (p painter) usage(text string) string {
	lines := strings.Split(text, "\n")
	section := ""
	for i, line := range lines {
		switch {
		case !strings.HasPrefix(line, " ") && strings.HasSuffix(line, ":"):
			section = line
			lines[i] = p.paint(yellow, line)
		case section == "Available Commands:":
			if m := usageCommand.FindStringSubmatch(line); m != nil {
				lines[i] = "  " + p.paint(green, m[1]) + m[2]
			}
		case section == "Flags:" || section == "Global Flags:":
			m := usageFlag.FindStringSubmatch(line)
			if m == nil {
				continue
			}
			short, long, kind, rest := m[1], m[2], m[3], m[4]
			names := "      "
			if short != "" {
				names = "  " + p.paint(green, short) + ", "
			}
			names += p.paint(green, long)
			if kind != "" {
				names += " " + p.paint(dim, kind[1:])
			}
			lines[i] = names + usageDefault.ReplaceAllStringFunc(rest, func(s string) string { return p.paint(dim, s) })
		}
	}
	return strings.Join(lines, "\n")
}
