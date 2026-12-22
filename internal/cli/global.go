package cli

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/fail"
)

// The flags every command takes: -C, which runs it in another folder, and --no-color.

// enterFolders changes the working directory to each of dirs in turn, as cd does. An empty one changes nothing.
func enterFolders(dirs []string) error {
	for _, dir := range dirs {
		if dir == "" {
			continue
		}
		info, err := os.Stat(dir)
		switch {
		case errors.Is(err, fs.ErrNotExist):
			return fail.New(fail.Internal, "no such folder "+dir, "check the path given to -C")
		case err == nil && !info.IsDir():
			return fail.New(fail.Internal, "not a folder: "+dir, "check the path given to -C")
		}
		denied := fail.New(fail.Internal, "cannot open folder "+dir, "check its permissions")
		if err != nil {
			return denied
		}
		// cd also sets PWD, and os.Getwd follows it, so a project reached through a symbolic link keeps the path the
		// user gave. os.Getwd ignores a PWD that does not name the current folder, so a join that goes wrong through a
		// link does no harm.
		pwd := dir
		if !filepath.IsAbs(dir) {
			wd, err := os.Getwd()
			if err != nil {
				return denied
			}
			pwd = filepath.Join(wd, dir)
		}
		if err := os.Chdir(dir); err != nil {
			return denied
		}
		if err := os.Setenv("PWD", pwd); err != nil {
			return err
		}
	}
	return nil
}

// completionArgs writes each -C<dir> of a line Tab completes as --dir=<dir>. cobra takes a short flag with its value
// attached, when it is the last flag before the word Tab completes, for one still waiting for a value, and offers file
// names.
func completionArgs(args []string) []string {
	if len(args) == 0 || (args[0] != cobra.ShellCompRequestCmd && args[0] != cobra.ShellCompNoDescRequestCmd) {
		return args
	}
	out := slices.Clone(args)
	// The last argument is the word being completed, which stays as typed.
	for i, arg := range out[:len(out)-1] {
		if arg == "--" {
			break
		}
		if dir, ok := strings.CutPrefix(arg, "-C"); ok && dir != "" {
			out[i] = "--dir=" + strings.TrimPrefix(dir, "=")
		}
	}
	return out
}

// completionFolders returns the folders -C names on the command line Tab completes.
func completionFolders(c *cobra.Command) []string {
	// cobra parses the line twice before it calls a completion function, and each parse appends to the list.
	dirs, _ := c.Flags().GetStringArray("dir")
	return dirs[:len(dirs)/2]
}

// wantsNoColor reports whether args hold --no-color as a flag. The arguments are read before cobra parses them, so
// help and the error for a mistyped flag are plain too.
func wantsNoColor(args []string) bool {
	want := false
	for _, arg := range args {
		if arg == "--" {
			break
		}
		if arg == "--no-color" {
			want = true
		} else if value, ok := strings.CutPrefix(arg, "--no-color="); ok {
			want, _ = strconv.ParseBool(value)
		}
	}
	return want
}
