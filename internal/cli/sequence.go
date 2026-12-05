package cli

import (
	"path/filepath"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/gitseq"
)

// sequenceCmd is the merge driver git calls for .diskette/sequence. Git runs it at the top level of the repository
// and passes the file's path from there, so the project folder is two levels above PATH. An error exits 1, which
// leaves the file as a conflict.
func (a *app) sequenceCmd() *cobra.Command {
	return &cobra.Command{
		Use:    "sequence BASE OURS THEIRS PATH",
		Short:  "Merge two sequence files to the larger counter of each key (the git merge driver)",
		Hidden: true,
		Args:   args(4, "sequence BASE OURS THEIRS PATH"),
		RunE: func(_ *cobra.Command, got []string) error {
			cfg, err := config.Load(filepath.Dir(filepath.Dir(got[3])))
			if err != nil {
				return err
			}
			return gitseq.MergeSequence(got[1], got[2], cfg.Project.Key, cfg.Keys())
		},
	}
}
