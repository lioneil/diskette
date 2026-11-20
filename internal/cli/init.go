package cli

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
)

func (a *app) initCmd() *cobra.Command {
	var key, name string
	c := &cobra.Command{
		Use:   "init --key KEY",
		Short: "Make the current folder a diskette project",
		Args:  args(0, "init --key KEY [--name NAME]"),
		RunE: func(*cobra.Command, []string) error {
			wd, err := os.Getwd()
			if err != nil {
				return err
			}
			cfg, err := config.Init(wd, key, name)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"key": cfg.Project.Key, "root": cfg.Root})
			}
			fmt.Fprintf(a.stdout, "initialised %s in %s\n", cfg.Project.Key, cfg.Root)
			return nil
		},
	}
	c.Flags().StringVar(&key, "key", "", "the default key that new codes start with, such as DEV; list more under project.keys in .diskette/config.yml")
	c.Flags().StringVar(&name, "name", "", "project name (default: the folder name)")
	return c
}
