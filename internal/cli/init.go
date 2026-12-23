package cli

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/gitseq"
)

func (a *app) initCmd() *cobra.Command {
	var key, name string
	c := &cobra.Command{
		Use:     "init [--key KEY] [--name NAME]",
		Short:   "Make the current folder a diskette project",
		Example: examples("diskette init", `diskette init --key DEV --name "My shop"`),
		Long:    "Make the current folder a diskette project. Without --key, the key is the first letter of each word of the folder's name, or the first three characters of a one-word name, and DEV when that is not a valid key. In a git repository it also sets up the merge driver that resolves .diskette/sequence to the larger counter of each key.",
		Args:    args(0, "init [--key KEY] [--name NAME]"),
		RunE: func(cmd *cobra.Command, _ []string) error {
			wd, err := os.Getwd()
			if err != nil {
				return err
			}
			if !cmd.Flags().Changed("key") {
				key = config.DefaultKey(filepath.Base(wd))
			}
			cfg, err := config.Init(wd, key, name)
			if err != nil {
				return err
			}
			if err := gitseq.InstallDriver(wd); err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"key": cfg.Project.Key, "root": cfg.Root})
			}
			a.logo()
			a.info(fmt.Sprintf("initialised %s in %s", paintFor(a.stdout).paint(bold, cfg.Project.Key), cfg.Root))
			return nil
		},
	}
	c.Flags().StringVar(&key, "key", "", "the default key that new codes start with, such as DEV (default: taken from the folder name); list more under project.keys in .diskette/config.yml")
	c.Flags().StringVar(&name, "name", "", "project name (default: the folder name)")
	return c
}
