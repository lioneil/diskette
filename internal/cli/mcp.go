package cli

import (
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"sync"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/mcpserver"
	"github.com/lioneil/diskette/internal/userdb"
)

func (a *app) mcpCmd() *cobra.Command {
	var as string
	c := &cobra.Command{
		Use:     "mcp --as HANDLE",
		Short:   "Serve the tickets to an AI agent over MCP on stdin and stdout",
		Example: examples("diskette mcp --as claude", "claude mcp add diskette -- diskette mcp --as claude"),
		Long:    "Runs an MCP server on stdin and stdout until the agent disconnects. HANDLE, which must be on the team, is the reporter of the tickets the agent creates, the author of its comments and me in its searches. Register it with an agent, for example: claude mcp add diskette -- diskette mcp --as claude",
		Args:    args(0, "mcp --as HANDLE"),
		RunE: func(c *cobra.Command, _ []string) error {
			if as == "" {
				return fail.New(fail.Validation, "mcp needs --as HANDLE", "run diskette team list to see the handles")
			}
			return a.with(func(s *domain.Service) error {
				agent, err := s.As(as)
				if err != nil {
					return err
				}
				t := &mcp.IOTransport{Reader: io.NopCloser(a.stdin), Writer: nopWriteCloser{a.stdout}}
				err = mcpserver.New(agent, &sync.Mutex{}, Version).Run(c.Context(), t)
				if errors.Is(err, io.EOF) || errors.Is(err, io.ErrClosedPipe) {
					return nil
				}
				return err
			})
		},
	}
	c.Flags().StringVar(&as, "as", "", "the team handle the agent acts as")
	completeFlag(c, "as", completeHandle)
	c.AddCommand(a.mcpTokenCmd())
	return c
}

func (a *app) mcpTokenCmd() *cobra.Command {
	var rotate bool
	c := &cobra.Command{
		Use:     "token HANDLE",
		Short:   "Print the bearer token an agent sends to diskette serve's MCP endpoint",
		Example: examples("diskette mcp token claude", "diskette mcp token claude --rotate"),
		Long:    "Prints the token that acts as HANDLE, which must be on the team, in this project, making one the first time. While diskette serve runs, an agent sends it as Authorization: Bearer TOKEN to /mcp. The token is kept in diskette.sqlite in your config folder, readable by you alone. --rotate replaces it, and the old one stops working. diskette serve reads the team when it starts, so restart it after adding or removing a handle; a rotated token takes effect at once.",
		Args:    args(1, "mcp token HANDLE [--rotate]"),

		ValidArgsFunction: positional(completeHandle),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				if _, err := s.As(argv[0]); err != nil {
					return err
				}
				path, err := userdb.Path()
				if err != nil {
					return err
				}
				db, err := userdb.Open(path)
				if err != nil {
					return err
				}
				defer db.Close()
				token, err := db.Token(s.Config().Dir, argv[0], rotate)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(api.Token{Handle: argv[0], Token: token})
				}
				fmt.Fprintln(a.stdout, token)
				return nil
			})
		},
	}
	c.Flags().BoolVar(&rotate, "rotate", false, "replace the token with a new one")
	return c
}

// nopWriteCloser keeps stdout open when the MCP connection closes.
type nopWriteCloser struct{ io.Writer }

func (nopWriteCloser) Close() error { return nil }

// tokenLookup finds the handle an MCP bearer token acts as in project. It opens this user's database for each lookup,
// so a token minted or rotated while serve runs takes effect at once and a board no agent calls never creates it.
// A failed lookup returns a generic error and writes the original one to log, so the database path stays out of responses.
func tokenLookup(project string, log io.Writer) func(string) (string, bool, error) {
	return func(token string) (string, bool, error) {
		failed := func(err error) error {
			fmt.Fprintf(log, "mcp: could not check a token: %v\n", err)
			return fail.New(fail.Internal, "could not check the MCP token", "")
		}
		path, err := userdb.Path()
		if err != nil {
			return "", false, failed(err)
		}
		if _, err := os.Stat(path); errors.Is(err, fs.ErrNotExist) {
			return "", false, nil
		}
		db, err := userdb.Open(path)
		if err != nil {
			return "", false, failed(err)
		}
		defer db.Close()
		handle, ok, err := db.Handle(project, token)
		if err != nil {
			return "", false, failed(err)
		}
		return handle, ok, nil
	}
}
