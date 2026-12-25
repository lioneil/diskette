// Command commandpage writes the wiki's page of commands from their help text, so the page says what the binary
// prints. Run it from the repository root:
//
//	go run ./scripts/commandpage
package main

import (
	"bytes"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"

	"github.com/lioneil/diskette/internal/cli"
)

const header = `---
publish: true
---

# Commands

Every command of ` + "`diskette`" + ` with the text its ` + "`--help`" + ` flag prints, generated from that text by ` + "`go run ./scripts/commandpage`" + `.
`

func main() {
	text, err := page()
	if err == nil {
		err = os.WriteFile(filepath.Join("docs", "wiki", "guide", "commands.md"), []byte(text), 0o644)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

// page is the whole commands page: the global flags once, then a section for each command diskette --help lists.
func page() (string, error) {
	root, err := help()
	if err != nil {
		return "", err
	}
	var sections strings.Builder
	global := ""
	var add func(level int, command []string) error
	add = func(level int, command []string) error {
		text, err := help(command...)
		if err != nil {
			return err
		}
		text, flags := cut(text, "Global Flags:")
		if global == "" {
			global = flags
		}
		fmt.Fprintf(&sections, "\n%s diskette %s\n\n%s", strings.Repeat("#", level), strings.Join(command, " "), fence(text))
		for _, sub := range subcommands(text) {
			if err := add(level+1, append(slices.Clone(command), sub)); err != nil {
				return err
			}
		}
		return nil
	}
	for _, command := range subcommands(root) {
		if err := add(2, []string{command}); err != nil {
			return "", err
		}
	}
	return header + "\n## Global flags\n\nEvery command takes these flags.\n\n" + fence(global) + sections.String(), nil
}

// help runs a command with --help in this process. The output is a buffer, so it has no color.
func help(command ...string) (string, error) {
	var out, errOut bytes.Buffer
	args := append(slices.Clone(command), "--help")
	if code := cli.Execute(args, strings.NewReader(""), &out, &errOut); code != 0 {
		return "", fmt.Errorf("diskette %s: exit %d: %s", strings.Join(args, " "), code, errOut.String())
	}
	return out.String(), nil
}

// cut takes the section under heading, which ends at a blank line, out of a help text. It returns the text without
// the section and the section's lines.
func cut(text, heading string) (string, string) {
	before, after, ok := strings.Cut(text, "\n"+heading+"\n")
	if !ok {
		return text, ""
	}
	section, rest, found := strings.Cut(after, "\n\n")
	if found {
		before += "\n" + rest
	}
	return before, section
}

// subcommands lists the names under Available Commands, which leaves hidden commands out.
func subcommands(text string) []string {
	_, section := cut(text, "Available Commands:")
	var names []string
	for _, line := range strings.Split(section, "\n") {
		if fields := strings.Fields(line); len(fields) > 0 {
			names = append(names, fields[0])
		}
	}
	return names
}

func fence(text string) string {
	return "```text\n" + strings.TrimRight(text, "\n") + "\n```\n"
}
