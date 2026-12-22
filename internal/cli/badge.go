package cli

import (
	"fmt"
	"io"
	"strings"
	"unicode"
	"unicode/utf8"
)

// badgeKind is the level of a badged line: INFO, WARN or ERROR.
type badgeKind int

const (
	badgeInfo badgeKind = iota
	badgeWarn
	badgeError
)

// sentence starts s with a capital and ends it with a full stop, for a badged line.
func sentence(s string) string {
	if s == "" {
		return s
	}
	s = capital(s)
	if !strings.ContainsAny(s[len(s)-1:], ".?!") {
		s += "."
	}
	return s
}

// capital starts s with a capital letter.
func capital(s string) string {
	if s == "" {
		return s
	}
	r, size := utf8.DecodeRuneInString(s)
	return string(unicode.ToUpper(r)) + s[size:]
}

// writeBadge writes one INFO, WARN or ERROR message to w. With color it writes a badged block: a blank line above it
// when it is the command's first, the badge and the message, the dimmed hint under a blank line, and a closing blank
// line, so a run of blocks is one blank line apart. Without color it writes the plain lines scripts read: the INFO
// message alone, "warning: " before a warning, and "error: " and "hint: " lines for an error and a warning.
func writeBadge(w io.Writer, color, first bool, kind badgeKind, message, hint string) {
	if !color {
		switch kind {
		case badgeInfo:
			fmt.Fprintln(w, message)
			if hint != "" {
				fmt.Fprintln(w, "hint: "+hint)
			}
		case badgeWarn:
			fmt.Fprintln(w, "warning: "+message)
			if hint != "" {
				fmt.Fprintln(w, "hint: "+hint)
			}
		case badgeError:
			fmt.Fprintln(w, "error: "+message)
			if hint != "" {
				fmt.Fprintln(w, "hint: "+hint)
			}
		}
		return
	}
	p := painter(color)
	var b strings.Builder
	if first {
		b.WriteString("\n")
	}
	switch kind {
	case badgeInfo:
		// An INFO line may end with an address or a path, which a full stop would run into.
		b.WriteString("  " + p.paint(infoBadge, " INFO ") + " " + capital(message) + "\n")
	case badgeWarn:
		b.WriteString("  " + p.paint(warnBadge, " WARN ") + " " + sentence(message) + "\n")
	case badgeError:
		b.WriteString("  " + p.paint(errorBadge, " ERROR ") + " " + sentence(message) + "\n")
	}
	if hint != "" {
		b.WriteString("\n  " + p.paint(dim, capital(hint)) + "\n")
	}
	b.WriteString("\n")
	_, _ = io.WriteString(w, b.String())
}

// badge writes one message to w, badged when w is a terminal.
func (a *app) badge(w io.Writer, kind badgeKind, message, hint string) {
	color, _ := terminal(w)
	writeBadge(w, color, !a.badged, kind, message, hint)
	if color {
		a.badged = true
	}
}

// info prints a status line on stdout.
func (a *app) info(message string) { a.badge(a.stdout, badgeInfo, message, "") }

// infoHint prints a status line on stdout with a hint under it.
func (a *app) infoHint(message, hint string) { a.badge(a.stdout, badgeInfo, message, hint) }

// details prints the further lines of a result, each a label and its text. On a terminal they are indented under the
// INFO block with the label dim, and followed by a blank line.
func (a *app) details(lines [][2]string) {
	p := paintFor(a.stdout)
	indent := ""
	if p {
		indent = "  "
	}
	for _, l := range lines {
		fmt.Fprintf(a.stdout, "%s%s %s\n", indent, p.paint(dim, l[0]+":"), l[1])
	}
	if p && len(lines) > 0 {
		fmt.Fprintln(a.stdout)
	}
}

// warn prints a warning on stderr.
func (a *app) warn(message string) { a.badge(a.stderr, badgeWarn, message, "") }

// fail prints an error and its hint on stderr.
func (a *app) fail(message, hint string) { a.badge(a.stderr, badgeError, message, hint) }
