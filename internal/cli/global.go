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
		if info, err := os.Stat(dir); err != nil {
			return folderError(dir, err)
		} else if !info.IsDir() {
			return fail.New(fail.Internal, "not a folder: "+dir, "check the path given to -C")
		}
		// cd also sets PWD, and os.Getwd follows it, so a project reached through a symbolic link keeps the path the
		// user gave. Clean and Join drop a .. with the name before it, which after a link names another folder. os.Getwd
		// ignores such a PWD, since it does not name the current folder. Without Clean it would accept the path as typed,
		// and the first command to clean it would leave for that other folder.
		pwd := filepath.Clean(dir)
		if !filepath.IsAbs(dir) {
			wd, err := os.Getwd()
			if err != nil {
				return folderError(dir, err)
			}
			pwd = filepath.Join(wd, dir)
		}
		if err := os.Chdir(dir); err != nil {
			return folderError(dir, err)
		}
		if err := os.Setenv("PWD", pwd); err != nil {
			return err
		}
	}
	return nil
}

// folderError says why the folder given to -C could not be entered.
func folderError(dir string, err error) error {
	switch {
	case errors.Is(err, fs.ErrNotExist):
		return fail.New(fail.Internal, "no such folder "+dir, "check the path given to -C")
	case errors.Is(err, fs.ErrPermission):
		return fail.New(fail.Internal, "cannot open folder "+dir, "check its permissions")
	}
	return fail.New(fail.Internal, "cannot open folder "+dir, "check the path given to -C")
}

// completionArgs rewrites each short flag with its value attached on a line Tab completes, as -tbug, in the long form,
// --type=bug. cobra takes such a flag, when it is the last one before the word Tab completes, for a name it does not
// know or for one still waiting for a value. The flags are those of the command the line names under root.
func completionArgs(root *cobra.Command, args []string) []string {
	if len(args) < 2 || (args[0] != cobra.ShellCompRequestCmd && args[0] != cobra.ShellCompNoDescRequestCmd) {
		return args
	}
	out := slices.Clone(args)
	// The last argument is the word being completed, which stays as typed.
	typed := out[1 : len(out)-1]
	// Find gives root for an unknown command. It fails only for a root with no Args, and this one has cobra.NoArgs.
	c, _, _ := root.Find(typed)
	// Asking for the inherited flags adds them to c.Flags().
	c.InheritedFlags()
	for i, arg := range typed {
		if arg == "--" {
			break
		}
		if len(arg) <= 2 || arg[0] != '-' {
			continue
		}
		// A flag with a NoOptDefVal takes no value, so the letters after it are more flags.
		if f := c.Flags().ShorthandLookup(arg[1:2]); f != nil && f.NoOptDefVal == "" {
			typed[i] = "--" + f.Name + "=" + strings.TrimPrefix(arg[2:], "=")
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
