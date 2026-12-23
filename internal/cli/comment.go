package cli

import (
	"fmt"
	"io"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) commentCmd() *cobra.Command {
	var replyTo string
	c := &cobra.Command{
		Use:     `comment CODE "text"`,
		Short:   "Add a comment to a ticket",
		Example: examples(`diskette comment DEV-0001 "Fixed the login form"`, "git log -1 --format=%B | diskette comment DEV-0001 -"),
		Long:    "Writes the comment as a file in the ticket's comments folder, by the handle diskette whoami prints. Text of - reads the comment from stdin.",
		Args:    args(2, `comment CODE "text" [--reply-to ID]`),

		ValidArgsFunction: positional(completeTicket),
		RunE: func(_ *cobra.Command, argv []string) error {
			text := argv[1]
			if text == "-" {
				data, err := io.ReadAll(a.stdin)
				if err != nil {
					return err
				}
				text = string(data)
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			c, err := s.Comment(argv[0], domain.NewComment{Text: text, ReplyTo: replyTo})
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(c)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, c.ID), c.Path)
			return nil
		},
	}
	c.Flags().StringVar(&replyTo, "reply-to", "", "ID of the comment this one answers")
	return c
}
