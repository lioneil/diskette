package cli

import (
	"io"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) wikiCmd() *cobra.Command {
	wiki := &cobra.Command{
		Use:     "wiki",
		Short:   "Read the wiki pages under docs/wiki",
		Example: examples("diskette wiki list", "diskette wiki show coding/home"),
		Long:    "The pages are the Markdown files under docs/wiki. PAGE is a file's path under that folder with / and without .md, such as coding/home. Files and folders whose names start with a dot are not pages. The names home, sidebar and footer at the top of docs/wiki are reserved for the wiki's home page, sidebar and footer.",
		Args:    args(0, "wiki list|show"),
		RunE:    func(c *cobra.Command, _ []string) error { return c.Help() },
	}
	wiki.AddCommand(a.wikiListCmd(), a.wikiShowCmd())
	return wiki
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
			return a.with(func(s *domain.Service) error {
				page, err := s.WikiPage(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(page)
				}
				_, err = io.WriteString(a.stdout, page.Content)
				return err
			})
		},
	}
}
