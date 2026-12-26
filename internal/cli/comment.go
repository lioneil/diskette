package cli

import (
	"bufio"
	"fmt"
	"io"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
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
			text, err := a.commentText(argv[1])
			if err != nil {
				return err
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
			return a.printComment(c)
		},
	}
	c.Flags().StringVar(&replyTo, "reply-to", "", "ID of the comment this one answers")
	c.AddCommand(a.commentEditCmd(), a.commentDeleteCmd())
	return c
}

func (a *app) commentEditCmd() *cobra.Command {
	return &cobra.Command{
		Use:     `edit CODE ID "text"`,
		Short:   "Change the text of your comment",
		Example: examples(`diskette comment edit DEV-0001 20261225-133923-sam "Fixed the login and signup forms"`, "git log -1 --format=%B | diskette comment edit DEV-0001 20261225-133923-sam -"),
		Long:    "Replaces the text of a comment and records when. Only its author, by the handle diskette whoami prints, can edit it. Text of - reads the new text from stdin.",
		Args:    args(3, `comment edit CODE ID "text"`),

		ValidArgsFunction: positional(completeTicket),
		RunE: func(_ *cobra.Command, argv []string) error {
			text, err := a.commentText(argv[2])
			if err != nil {
				return err
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			c, err := s.EditComment(argv[0], argv[1], domain.CommentEdit{Text: text})
			if err != nil {
				return err
			}
			return a.printComment(c)
		},
	}
}

func (a *app) commentDeleteCmd() *cobra.Command {
	var yes bool
	c := &cobra.Command{
		Use:     "delete CODE ID",
		Short:   "Remove your comment",
		Example: examples("diskette comment delete DEV-0001 20261225-133923-sam", "diskette comment delete DEV-0001 20261225-133923-sam --yes"),
		Long:    "Removes the comment's file after asking. Only its author, by the handle diskette whoami prints, can delete it.",
		Args:    args(2, "comment delete CODE ID [--yes]"),

		ValidArgsFunction: positional(completeTicket),
		RunE: func(_ *cobra.Command, argv []string) error {
			code, id := argv[0], argv[1]
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			if err := s.CheckOwnComment(code, id); err != nil {
				return err
			}
			p := paintFor(a.stdout)
			if !yes {
				if a.json {
					return fail.New(fail.Validation, "comment delete with --json needs --yes", "")
				}
				fmt.Fprintf(a.stdout, "%s %s ", p.paint(green, "Delete comment "+id+"?"), p.paint(yellow, "[y/N]"))
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				// The question is not a block, so the next block needs a blank line above it.
				a.badged = false
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					a.info("kept " + p.paint(bold, id))
					return nil
				}
			}
			if err := s.DeleteComment(code, id); err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"deleted": id})
			}
			a.info("deleted " + p.paint(bold, id))
			return nil
		},
	}
	c.Flags().BoolVar(&yes, "yes", false, "skip the confirmation")
	return c
}

// commentText is the text argument of a comment command, read from stdin when it is -.
func (a *app) commentText(arg string) (string, error) {
	if arg != "-" {
		return arg, nil
	}
	data, err := io.ReadAll(a.stdin)
	return string(data), err
}

// printComment prints a written comment's ID and path, or the whole comment with --json.
func (a *app) printComment(c api.Comment) error {
	if a.json {
		return a.printJSON(c)
	}
	fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, c.ID), c.Path)
	return nil
}
