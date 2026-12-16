package cli

import (
	"bytes"
	"testing"
)

func TestWriteBadge(t *testing.T) {
	const (
		info = "\x1b[97;44;1m"
		warn = "\x1b[30;43;1m"
		fail = "\x1b[97;41;1m"
		dim  = "\x1b[2m"
		rst  = "\x1b[0m"
	)
	cases := []struct {
		name          string
		color, first  bool
		kind          badgeKind
		message, hint string
		want          string
	}{
		{"plain info", false, true, badgeInfo, "serving Shop at http://localhost:7700", "", "serving Shop at http://localhost:7700\n"},
		{"plain info with a hint", false, true, badgeInfo, "Updated diskette 0.1.0 to 0.2.0", "restart the boards", "Updated diskette 0.1.0 to 0.2.0\nhint: restart the boards\n"},
		{"plain warning", false, true, badgeWarn, "links were not rewritten: denied", "", "warning: links were not rewritten: denied\n"},
		{"plain warning with hint", false, true, badgeWarn, "you are not on the team, so no ticket can be assigned to you", "run diskette team add ada", "warning: you are not on the team, so no ticket can be assigned to you\nhint: run diskette team add ada\n"},
		{"plain error with hint", false, true, badgeError, "unknown column nowhere", "run diskette list", "error: unknown column nowhere\nhint: run diskette list\n"},
		{"plain error without hint", false, false, badgeError, "boom", "", "error: boom\n"},
		{"first info", true, true, badgeInfo, "serving Shop at http://localhost:7700", "", "\n  " + info + " INFO " + rst + " Serving Shop at http://localhost:7700\n\n"},
		{"later warning", true, false, badgeWarn, "the board has no login", "", "  " + warn + " WARN " + rst + " The board has no login.\n\n"},
		{"first warning keeps its own stop", true, true, badgeWarn, "is it open?", "", "\n  " + warn + " WARN " + rst + " Is it open?\n\n"},
		{"first error with hint", true, true, badgeError, "unknown column nowhere", "run diskette list", "\n  " + fail + " ERROR " + rst + " Unknown column nowhere.\n\n  " + dim + "Run diskette list" + rst + "\n\n"},
		{"first rune is capitalised whole", true, false, badgeWarn, "élan is gone", "", "  " + warn + " WARN " + rst + " Élan is gone.\n\n"},
		{"later error without hint", true, false, badgeError, "boom", "", "  " + fail + " ERROR " + rst + " Boom.\n\n"},
	}
	for _, c := range cases {
		var b bytes.Buffer
		writeBadge(&b, c.color, c.first, c.kind, c.message, c.hint)
		if b.String() != c.want {
			t.Errorf("%s:\n got %q\nwant %q", c.name, b.String(), c.want)
		}
	}
}
