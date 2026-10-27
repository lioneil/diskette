// Package cli is the diskette command line.
package cli

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

type app struct {
	json   bool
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
	root.PersistentFlags().BoolVar(&a.json, "json", false, "print JSON")
	root.SetFlagErrorFunc(func(c *cobra.Command, err error) error {
		return fail.New(fail.Validation, err.Error(), "run "+c.CommandPath()+" --help")
	})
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
	return 0
}

// report prints err (as the error shape with --json) and returns its exit code.
func (a *app) report(err error) int {
	f := fail.As(err)
	if a.json {
		_ = json.NewEncoder(a.stdout).Encode(api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
	} else {
		fmt.Fprintln(a.stderr, "error: "+f.Message)
		if f.Hint != "" {
			fmt.Fprintln(a.stderr, "hint: "+f.Hint)
		}
	}
	return fail.ExitCode(f)
}

// printJSON writes v as one line of JSON.
func (a *app) printJSON(v any) error {
	return json.NewEncoder(a.stdout).Encode(v)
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
