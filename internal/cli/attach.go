package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) attachCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "attach CODE FILE",
		Short:   "Add an image to a ticket",
		Example: examples("diskette attach DEV-0001 ~/Pictures/login.png"),
		Long:    "Copies FILE into the images folder of the ticket and prints the Markdown that shows it in the ticket file. A comment needs another path, which --json prints as comment_markdown.\n\nThe words between the brackets of that Markdown describe the image, and the board shows them under it. A new image has none.\n\nFILE is a PNG, JPEG, GIF, WebP or SVG image of up to 10 MB.",
		Args:    args(2, "attach CODE FILE"),

		ValidArgsFunction: positional(completeTicket, completeFile),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				data, err := domain.ReadImage(argv[1])
				if err != nil {
					return err
				}
				image, err := s.Attach(argv[0], argv[1], data)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(image)
				}
				fmt.Fprintln(a.stdout, image.Markdown)
				return nil
			})
		},
	}
}
