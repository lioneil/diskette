package cli

import (
	"fmt"
	"slices"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

// whoamiSources is the phrase after the handle and name for each place an identity comes from.
var whoamiSources = map[string]string{
	"set":     "set with diskette whoami",
	"team":    "the team member matching your git user",
	"git":     "from your git user",
	"machine": "from your machine login",
}

// shellDoubleQuoted escapes what a POSIX shell reads inside double quotes.
var shellDoubleQuoted = strings.NewReplacer(`\`, `\\`, `"`, `\"`, `$`, `\$`, "`", "\\`")

func (a *app) whoamiCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "whoami [HANDLE]",
		Short:   "Print the handle this clone acts as, or set it",
		Example: examples("diskette whoami", "diskette whoami mara"),
		Long:    "Without HANDLE, prints the handle this clone acts as and where it came from: the handle set for this clone, else the team member whose email is git's user.email or whose name is git's user.name, else a handle made from git's user.email or user.name, else one made from the machine login. A handle made from git or the login is never written to a file, and no ticket can be assigned to it until it is on the team. With HANDLE, which must be on the team, sets it in .diskette/local.yml, which git ignores.",
		Args:    maxArgs(1, "whoami [HANDLE]"),

		ValidArgsFunction: positional(completeHandle),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			var me api.Me
			if len(argv) == 1 {
				me, err = s.SetMe(argv[0])
			} else {
				me, err = s.Me()
			}
			if err != nil {
				return err
			}
			if a.json {
				a.whoamiWarn(s, me)
				return a.printJSON(me)
			}
			p := paintFor(a.stdout)
			line := fmt.Sprintf("%s (%s)", p.paint(bold, me.Handle), me.Name)
			if phrase := whoamiSources[me.Source]; phrase != "" {
				line += ", " + p.paint(dim, phrase)
			}
			fmt.Fprintln(a.stdout, line)
			a.whoamiWarn(s, me)
			return nil
		},
	}
}

// whoamiWarn warns on stderr when the identity is made from git or the machine login and is not on the team.
func (a *app) whoamiWarn(s *domain.Service, me api.Me) {
	if me.Source != "git" && me.Source != "machine" || slices.Contains(s.Config().Handles(), me.Handle) {
		return
	}
	hint := "run diskette team add " + me.Handle
	if me.Name != me.Handle {
		hint += ` --name "` + shellDoubleQuoted.Replace(me.Name) + `"`
	}
	a.badge(a.stderr, badgeWarn, "you are not on the team, so no ticket can be assigned to you", hint)
}
