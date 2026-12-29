// Package cli is the diskette command line.
package cli

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"runtime/debug"
	"slices"
	"strings"
	"time"
	"unicode"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

type app struct {
	json bool
	// exit is the exit code when the command succeeds: check sets 1 when it finds a problem.
	exit   int
	stdin  io.Reader
	stdout io.Writer
	stderr io.Writer
	// badged is true once a badged block or the logo reached a terminal, so the next block needs no blank line above it.
	badged bool
}

// Version is the release version. A release build sets it with -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.1.0".
var Version = "dev"

// buildNote says which commit a dev build was made from, such as " (e23a77f4, 2026-12-28 22:04, uncommitted changes)",
// with the commit's date in local time. It is empty for a release, and for a build Go found no git data for.
func buildNote() string {
	info, ok := debug.ReadBuildInfo()
	if Version != "dev" || !ok {
		return ""
	}
	vcs := map[string]string{}
	for _, s := range info.Settings {
		vcs[s.Key] = s.Value
	}
	commit := vcs["vcs.revision"]
	if len(commit) < 8 {
		return ""
	}
	note := commit[:8]
	if at, err := time.Parse(time.RFC3339, vcs["vcs.time"]); err == nil {
		note += ", " + at.Local().Format("2006-01-02 15:04")
	}
	if vcs["vcs.modified"] == "true" {
		note += ", uncommitted changes"
	}
	return " (" + note + ")"
}

// Execute runs the command line and returns the process exit code.
func Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int {
	// A Windows update leaves the old binary beside the new one; remove it before anything else runs, --version and --help included.
	cleanAfterUpdate()
	a := &app{stdin: stdin, stdout: stdout, stderr: stderr}
	root := &cobra.Command{
		Use:           "diskette",
		Short:         "A local-first issue tracker that keeps tickets as markdown files",
		Example:       examples("diskette init", `diskette new "First ticket"`, "diskette serve --open"),
		Args:          cobra.NoArgs,
		RunE:          func(c *cobra.Command, _ []string) error { return c.Help() },
		SilenceErrors: true,
		SilenceUsage:  true,
	}
	root.Version = Version
	// NO_COLOR is what every reader of color checks, and a process diskette starts inherits it.
	if wantsNoColor(args) {
		os.Setenv("NO_COLOR", "1")
	}
	root.SetVersionTemplate(logoText(stdout) + "diskette " + paintFor(stdout).paint(green, "{{.Version}}") + buildNote() + "\n")
	// Every command inherits the help function. It follows cobra's default one, with the usage text painted, and is not
	// set without color, so plain help stays cobra's own.
	if p := paintFor(stdout); p {
		root.SetHelpFunc(func(c *cobra.Command, _ []string) {
			text := c.Long
			if text == "" {
				text = c.Short
			}
			if text = strings.TrimRightFunc(text, unicode.IsSpace); text != "" {
				fmt.Fprintf(c.OutOrStdout(), "%s\n\n", text)
			}
			if c.Runnable() || c.HasSubCommands() {
				fmt.Fprint(c.OutOrStdout(), p.usage(c.UsageString()))
			}
		})
	}
	// Tab offers file names only where a command takes a path, which names its own completion.
	root.CompletionOptions.SetDefaultShellCompDirective(cobra.ShellCompDirectiveNoFileComp)
	root.PersistentFlags().BoolVar(&a.json, "json", false, "print JSON")
	root.PersistentFlags().StringArrayP("dir", "C", nil, "run as if started in `dir`")
	root.PersistentFlags().Bool("no-color", false, "print without color, as NO_COLOR=1 does")
	completeFlag(root, "dir", completeFolder)
	// cobra adds its own help and version flags only where none exists, with a text that names the command. The
	// annotation is what stops Tab offering values after one of them.
	root.PersistentFlags().BoolP("help", "h", false, "show help")
	root.Flags().BoolP("version", "v", false, "print the version")
	byCobra := map[string][]string{cobra.FlagSetByCobraAnnotation: {"true"}}
	root.PersistentFlags().Lookup("help").Annotations = byCobra
	root.Flags().Lookup("version").Annotations = byCobra
	// The folders are entered once cobra has checked the flags and arguments, and not for --help or --version.
	root.PersistentPreRunE = func(c *cobra.Command, _ []string) error {
		// __complete parses no flags of its own, so the list is empty there and projectConfig enters the folders.
		dirs, _ := c.Flags().GetStringArray("dir")
		return enterFolders(dirs)
	}
	root.SetFlagErrorFunc(func(c *cobra.Command, err error) error {
		return fail.New(fail.Validation, err.Error(), "run "+c.CommandPath()+" --help")
	})
	root.AddCommand(a.initCmd(), a.newCmd(), a.showCmd(), a.findCmd(), a.editCmd(), a.moveCmd(), a.deleteCmd(), a.listCmd(), a.whoamiCmd(), a.teamCmd(), a.commentCmd(), a.linkCmd(), a.unlinkCmd(), a.docCmd(), a.attachCmd(), a.sprintCmd(), a.wikiCmd(), a.reindexCmd(), a.renumberCmd(), a.doctorCmd(), a.checkCmd(), a.importCmd(), a.serveCmd(), a.upCmd(), a.boardsCmd(), a.downCmd(), a.forgetCmd(), a.trayCmd(), a.mcpCmd(), a.sequenceCmd(), a.selfUpdateCmd(), a.releaseCheckCmd())
	root.SetArgs(completionArgs(root, args))
	root.SetIn(stdin)
	root.SetOut(stdout)
	root.SetErr(stderr)
	// A shell runs diskette completion each time it starts, and the hidden completion requests at each Tab, which is no
	// moment to look for a release or to store whether the check is off. Find cannot tell: cobra adds those commands only
	// as they run, so Find gives root.
	completing := func(arg string) bool {
		return arg == "completion" || arg == cobra.ShellCompRequestCmd || arg == cobra.ShellCompNoDescRequestCmd
	}
	if c, _, err := root.Find(args); err == nil && !(c == root && slices.ContainsFunc(args, completing)) {
		a.startReleaseCheck(c)
	}
	if err := root.Execute(); err != nil {
		if strings.HasPrefix(err.Error(), "unknown command") {
			err = fail.New(fail.Validation, err.Error(), "run diskette --help")
		}
		return a.report(err)
	}
	// cobra prints the version itself and runs no command, so the notice follows here.
	if root.Flags().Changed("version") {
		a.versionNotice()
	}
	return a.exit
}

// report prints err (as the error shape with --json, badged on a terminal) and returns its exit code.
func (a *app) report(err error) int {
	f := fail.As(err)
	if a.json {
		_ = a.encode(api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
	} else {
		a.fail(f.Message, f.Hint)
	}
	return fail.ExitCode(f)
}

// printJSON writes v as one line of JSON.
func (a *app) printJSON(v any) error { return a.encode(v) }

// encode writes v as JSON without escaping <, > and &, so ticket bodies keep their markup readable.
func (a *app) encode(v any) error {
	enc := json.NewEncoder(a.stdout)
	enc.SetEscapeHTML(false)
	return enc.Encode(v)
}

// examples is the text of a command's Examples section: each line indented as cobra indents its usage lines.
func examples(lines ...string) string { return "  " + strings.Join(lines, "\n  ") }

// args checks the number of positional arguments and reports a mismatch as a validation error.
func args(n int, usage string) cobra.PositionalArgs {
	return func(_ *cobra.Command, got []string) error {
		if len(got) != n {
			return fail.New(fail.Validation, fmt.Sprintf("expected %d argument(s), got %d", n, len(got)), "usage: diskette "+usage)
		}
		return nil
	}
}

// maxArgs allows up to n positional arguments and reports more as a validation error.
func maxArgs(n int, usage string) cobra.PositionalArgs {
	return func(_ *cobra.Command, got []string) error {
		if len(got) > n {
			return fail.New(fail.Validation, fmt.Sprintf("expected at most %d argument(s), got %d", n, len(got)), "usage: diskette "+usage)
		}
		return nil
	}
}

// minArgs requires at least n positional arguments and reports fewer as a validation error.
func minArgs(n int, usage string) cobra.PositionalArgs {
	return func(_ *cobra.Command, got []string) error {
		if len(got) < n {
			return fail.New(fail.Validation, fmt.Sprintf("expected at least %d argument(s), got %d", n, len(got)), "usage: diskette "+usage)
		}
		return nil
	}
}

// service opens the project that contains the working directory.
func (a *app) service() (*domain.Service, error) {
	wd, err := os.Getwd()
	if err != nil {
		return nil, err
	}
	cfg, err := config.Find(wd)
	if err != nil {
		return nil, err
	}
	s, err := domain.Open(cfg)
	if err != nil {
		return nil, err
	}
	s.Via, s.Warn = "cli", a.warn
	return s, nil
}

// fresh opens the project and refreshes the index, printing what the refresh skipped to stderr.
func (a *app) fresh() (*domain.Service, error) {
	s, err := a.service()
	if err != nil {
		return nil, err
	}
	ch, err := s.Refresh()
	if err != nil {
		s.Close()
		return nil, err
	}
	for _, w := range ch.Warnings {
		a.warn(w)
	}
	return s, nil
}
