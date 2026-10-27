package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"text/tabwriter"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func main() {
	root, err := os.Getwd()
	if err == nil {
		switch command(os.Args) {
		case "list":
			err = list(os.Stdout, root)
		case "mcp":
			err = newServer(root).Run(context.Background(), &mcp.StdioTransport{})
		default:
			fmt.Fprintln(os.Stderr, "usage: diskette list|mcp")
			os.Exit(2)
		}
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func command(args []string) string {
	if len(args) < 2 {
		return ""
	}
	return args[1]
}

func list(w io.Writer, root string) error {
	tickets, err := Scan(root)
	if err != nil {
		return err
	}
	if _, err := WriteIndex(root, tickets); err != nil {
		return err
	}

	table := tabwriter.NewWriter(w, 0, 0, 2, ' ', 0)
	fmt.Fprintln(table, "ID\tP\tSTATUS\tTITLE")
	for _, t := range tickets {
		fmt.Fprintf(table, "%s\t%d\t%s\t%s\n", t.Code, t.Priority, t.Status, t.Title)
	}
	return table.Flush()
}
