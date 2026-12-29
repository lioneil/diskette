package cli

import (
	"bufio"
	"cmp"
	"fmt"
	"io"
	"os"
	"path"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) wikiCmd() *cobra.Command {
	wiki := &cobra.Command{
		Use:     "wiki",
		Short:   "Read, write, rename, delete and resolve links in the wiki pages under docs/wiki",
		Example: examples("diskette wiki list", "diskette wiki show coding/home"),
		Long:    "The pages are the Markdown files under docs/wiki. PAGE is a file's path under that folder with / and without .md, such as coding/home. Files and folders whose names start with a dot are not pages. The names home, sidebar and footer at the top of docs/wiki are reserved for the wiki's home page, sidebar and footer.",
		Args:    args(0, "wiki list|show|write|rename|delete|resolve|backlinks"),
		RunE:    func(c *cobra.Command, _ []string) error { return c.Help() },
	}
	wiki.AddCommand(a.wikiListCmd(), a.wikiShowCmd(), a.wikiWriteCmd(), a.wikiRenameCmd(), a.wikiDeleteCmd(), a.wikiResolveCmd(), a.wikiBacklinksCmd())
	return wiki
}

func (a *app) wikiBacklinksCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "backlinks PAGE",
		Short:   "List the pages and tickets that link to a wiki page",
		Example: examples("diskette wiki backlinks coding/home", "diskette wiki backlinks coding/home --json"),
		Long:    "Lists the pages, then the tickets, that hold a relative link or a double-bracket link to the page. A ticket's description, comments and documents count. PAGE is the path diskette wiki list prints.",
		Args:    args(1, "wiki backlinks PAGE"),

		ValidArgsFunction: positional(completePage),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			backlinks, err := s.Backlinks(argv[0])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(backlinks)
			}
			if len(backlinks) == 0 {
				a.info("No pages or tickets link here")
				return nil
			}
			rows := [][]string{{"TYPE", "REF", "TITLE"}}
			for _, b := range backlinks {
				rows = append(rows, []string{b.Kind, cmp.Or(b.Page, b.Code), b.Title})
			}
			return writeRows(a.stdout, rows, nil)
		},
	}
}

func (a *app) wikiListCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "list",
		Short:   "List the wiki pages",
		Example: examples("diskette wiki list", "diskette wiki list --json"),
		Args:    args(0, "wiki list"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				pages, err := s.WikiPages()
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(pages)
				}
				if len(pages) == 0 {
					a.info("No wiki pages")
					return nil
				}
				rows := [][]string{{"PATH", "UPDATED", "TITLE"}}
				for _, p := range pages {
					updated, err := time.Parse(time.RFC3339, p.Updated)
					if err != nil {
						return err
					}
					rows = append(rows, []string{p.Path, updated.Format("2006-01-02 15:04"), p.Title})
				}
				return writeRows(a.stdout, rows, nil)
			})
		},
	}
}

func (a *app) wikiShowCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "show PAGE",
		Short:   "Print a wiki page's text",
		Example: examples("diskette wiki show home", "diskette wiki show coding/home --json"),
		Long:    "Prints the page's file as it is. PAGE is the path diskette wiki list prints, such as coding/home, with / and without .md.",
		Args:    args(1, "wiki show PAGE"),

		ValidArgsFunction: positional(completePage),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			page, err := s.WikiPage(argv[0])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(page)
			}
			_, err = io.WriteString(a.stdout, page.Content)
			return err
		},
	}
}

func (a *app) wikiResolveCmd() *cobra.Command {
	var from string
	c := &cobra.Command{
		Use:     "resolve NAME",
		Short:   "Show what a double-bracket link opens",
		Example: examples("diskette wiki resolve Components#Props", "diskette wiki resolve Components --from coding/home --json"),
		Long:    "NAME is what a link holds between its brackets, such as Components or Components#Props. --from is the page the link is on, which wins between pages of one name.",
		Args:    args(1, "wiki resolve NAME [--from PAGE]"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			link, err := s.ResolveWikiLink(argv[0], from)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(link)
			}
			switch {
			case link.Ticket != "":
				fmt.Fprintln(a.stdout, link.Ticket)
			case link.Found && link.Anchor != "":
				fmt.Fprintln(a.stdout, link.Page+"#"+link.Anchor)
			case link.Found:
				fmt.Fprintln(a.stdout, link.Page)
			default:
				a.info("No page or ticket is named " + argv[0])
			}
			return nil
		},
	}
	c.Flags().StringVar(&from, "from", "", "the page the link is on")
	completeFlag(c, "from", completePage)
	return c
}

func (a *app) wikiWriteCmd() *cobra.Command {
	var file, expectedHash string
	c := &cobra.Command{
		Use:     "write PAGE",
		Short:   "Create or replace a wiki page",
		Example: examples("diskette wiki write work/onboarding --file onboarding.md", "diskette wiki write work/onboarding --file onboarding.md --expected-hash HASH"),
		Long:    "Writes the page from the file --file names, or from standard input without it, and ends it with one line ending: CRLF when every line has one, and LF otherwise. Without --expected-hash the page is new, and the folders it needs are made. To replace a page, send the hash that diskette wiki show PAGE --json prints, so a change made since you read it is never overwritten.",
		Args:    args(1, "wiki write PAGE [--file FILE] [--expected-hash HASH]"),

		ValidArgsFunction: positional(completePage),
		RunE: func(c *cobra.Command, argv []string) error {
			var data []byte
			var err error
			if c.Flags().Changed("file") {
				if data, err = os.ReadFile(file); err != nil {
					return fail.New(fail.Validation, fmt.Sprintf("cannot read %s: %v", file, err), "")
				}
			} else if data, err = io.ReadAll(a.stdin); err != nil {
				return err
			}
			return a.with(func(s *domain.Service) error {
				page, err := s.WritePage(argv[0], string(data), expectedHash)
				if err != nil {
					// A conflict that comes with a page is a new page's name that this page has already.
					if f := fail.As(err); f.Kind == fail.Conflict && page.Path != "" {
						return fail.New(f.Kind, f.Message, "read it with diskette wiki show "+page.Path+" --json and send its hash with --expected-hash")
					}
					return err
				}
				if a.json {
					return a.printJSON(page)
				}
				fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, page.Path), path.Join("docs/wiki", page.Path+".md"))
				return nil
			})
		},
	}
	c.Flags().StringVar(&file, "file", "", "read the page from a file")
	c.Flags().StringVar(&expectedHash, "expected-hash", "", "replace the page that has this hash")
	completeFlag(c, "file", completeFile)
	return c
}

func (a *app) wikiRenameCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "rename FROM TO",
		Short:   "Rename or move a wiki page and rewrite the links to it",
		Example: examples("diskette wiki rename work/onboarding team/onboarding", "diskette wiki rename work/onboarding work/welcome --json"),
		Long:    "FROM and TO are page paths under docs/wiki without .md. Relative links to the page are rewritten, and double-bracket links when the file's name changes. Git sees the move once you stage it.",
		Args:    args(2, "wiki rename FROM TO"),

		ValidArgsFunction: positional(completePage),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				out, err := s.RenamePage(argv[0], argv[1])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(out)
				}
				p := paintFor(a.stdout)
				a.info("renamed " + p.paint(bold, out.From) + " to " + p.paint(bold, out.Page.Path))
				for _, file := range out.Updated {
					a.info("updated " + file)
				}
				for _, f := range out.Failed {
					a.warn("could not update " + f.Path + ": " + f.Error)
				}
				for _, r := range out.Retargeted {
					a.warn(r.Link + " in " + r.Path + " now opens " + r.Opens)
				}
				return nil
			})
		},
	}
}

func (a *app) wikiDeleteCmd() *cobra.Command {
	var yes bool
	c := &cobra.Command{
		Use:     "delete PAGE",
		Short:   "Remove a wiki page",
		Example: examples("diskette wiki delete work/onboarding", "diskette wiki delete work/onboarding --yes"),
		Long:    "Removes the page's file after asking. The home page, sidebar and footer cannot be deleted.",
		Args:    args(1, "wiki delete PAGE [--yes]"),

		ValidArgsFunction: positional(completePage),
		RunE: func(_ *cobra.Command, argv []string) error {
			page := argv[0]
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			if err := s.CheckDeletePage(page); err != nil {
				return err
			}
			p := paintFor(a.stdout)
			if !yes {
				if a.json {
					return fail.New(fail.Validation, "wiki delete with --json needs --yes", "")
				}
				fmt.Fprintf(a.stdout, "%s %s ", p.paint(green, "Delete page "+page+"?"), p.paint(yellow, "[y/N]"))
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				// The question is not a block, so the next block needs a blank line above it.
				a.badged = false
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					a.info("kept " + p.paint(bold, page))
					return nil
				}
			}
			if err := s.DeletePage(page); err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"deleted": page})
			}
			a.info("deleted " + p.paint(bold, page))
			return nil
		},
	}
	c.Flags().BoolVar(&yes, "yes", false, "skip the confirmation")
	return c
}
