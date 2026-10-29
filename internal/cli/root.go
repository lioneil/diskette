// Package cli is the diskette command line.
package cli

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strings"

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
}

// Execute runs the command line and returns the process exit code.
func Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int {
	a := &app{stdin: stdin, stdout: stdout, stderr: stderr}
	root := &cobra.Command{
		Use:           "diskette",
		Short:         "A local-first issue tracker that keeps tickets as markdown files",
		Args:          cobra.NoArgs,
		RunE:          func(c *cobra.Command, _ []string) error { return c.Help() },
		SilenceErrors: true,
		SilenceUsage:  true,
	}
	root.CompletionOptions.DisableDefaultCmd = true
	root.PersistentFlags().BoolVar(&a.json, "json", false, "print JSON")
	root.SetFlagErrorFunc(func(c *cobra.Command, err error) error {
		return fail.New(fail.Validation, err.Error(), "run "+c.CommandPath()+" --help")
	})
	root.AddCommand(a.initCmd(), a.newCmd(), a.showCmd(), a.findCmd(), a.editCmd(), a.moveCmd(), a.deleteCmd(), a.listCmd(), a.whoamiCmd(), a.teamCmd(), a.commentCmd(), a.linkCmd(), a.unlinkCmd(), a.docCmd(), a.sprintCmd(), a.reindexCmd(), a.renumberCmd(), a.doctorCmd(), a.checkCmd(), a.importCmd(), a.serveCmd(), a.mcpCmd())
	root.SetArgs(args)
	root.SetIn(stdin)
	root.SetOut(stdout)
	root.SetErr(stderr)
	if err := root.Execute(); err != nil {
		if strings.HasPrefix(err.Error(), "unknown command") {
			err = fail.New(fail.Validation, err.Error(), "run diskette --help")
		}
		return a.report(err)
	}
	return a.exit
}

const errorBadge = "\x1b[97;41;1m"

// sentence starts s with a capital and ends it with a full stop, for a badged line.
func sentence(s string) string {
	if s == "" {
		return s
	}
	s = strings.ToUpper(s[:1]) + s[1:]
	if !strings.ContainsAny(s[len(s)-1:], ".?!") {
		s += "."
	}
	return s
}

// report prints err (as the error shape with --json, badged on a terminal) and returns its exit code.
func (a *app) report(err error) int {
	f := fail.As(err)
	if a.json {
		_ = a.encode(api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
	} else if color, _ := terminal(a.stderr); color {
		fmt.Fprintf(a.stderr, "\n  %s ERROR %s %s\n", errorBadge, reset, sentence(f.Message))
		if f.Hint != "" {
			fmt.Fprintf(a.stderr, "\n  %s%s%s\n", dim, strings.ToUpper(f.Hint[:1])+f.Hint[1:], reset)
		}
		fmt.Fprintln(a.stderr)
	} else {
		fmt.Fprintln(a.stderr, "error: "+f.Message)
		if f.Hint != "" {
			fmt.Fprintln(a.stderr, "hint: "+f.Hint)
		}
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
	s.Warn = func(message string) { fmt.Fprintln(a.stderr, "warning: "+message) }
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
		fmt.Fprintln(a.stderr, "warning: "+w)
	}
	return s, nil
}
