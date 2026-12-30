// Package wikilink finds the double-bracket links of Markdown text, such as [[Name#heading|label]], and tells what each
// one opens. It reads no file.
package wikilink

import (
	"cmp"
	"path"
	"regexp"
	"slices"
	"strings"
	"unicode"

	"github.com/lioneil/diskette/internal/mdlink"
)

// Link is one double-bracket link. Start and End are the byte offsets of the whole link, from its [[ to just after its
// ]]. Target is the name with its #heading as written, Name the page or ticket named, Anchor the slug of the heading
// and Label the words to show in the link's place.
type Link struct {
	Start, End                  int
	Target, Name, Anchor, Label string
}

// The kinds of Result.
const (
	KindPage          = "page"
	KindTicket        = "ticket"
	KindHeading       = "heading"
	KindMissingTicket = "missing-ticket"
	KindMissingPage   = "missing-page"
)

// Result is what a link's name opens: its kind, with the page's path or the ticket's code when there is one.
type Result struct{ Kind, Page, Ticket string }

var (
	link        = regexp.MustCompile(`\[\[([^\[\]\n]+)\]\]`)
	frontMatter = regexp.MustCompile(`^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?`)
)

// Parse reads the text between the brackets of a link, where \| stands for |. It leaves Start and End zero.
func Parse(inner string) Link {
	target, label, _ := strings.Cut(strings.ReplaceAll(inner, `\|`, "|"), "|")
	name, heading, _ := strings.Cut(target, "#")
	return Link{
		Target: strings.TrimSpace(target),
		Name:   strings.TrimSpace(name),
		Anchor: Slug(heading),
		Label:  strings.TrimSpace(label),
	}
}

// Find lists the links of text in order. Double brackets are plain text in the front matter, in code, in an HTML comment
// and in the text of a Markdown link, after ! or \, before (, when they name nothing or a path with /, and in a table
// row when their | has no \ before it.
func Find(text string) []Link {
	at := len(frontMatter.FindString(text))
	body := text[at:]
	code := mdlink.CodeRanges(body)
	links := mdlink.Find(body)
	var out []Link
	for _, m := range link.FindAllStringSubmatchIndex(body, -1) {
		start, end := m[0], m[1]
		inner := body[m[2]:m[3]]
		if slices.ContainsFunc(code, func(r [2]int) bool { return start >= r[0] && start < r[1] }) ||
			slices.ContainsFunc(links, func(l mdlink.Link) bool { return l.Open >= 0 && start >= l.Open && start < l.Close }) ||
			escaped(body[:start]) || strings.HasPrefix(body[end:], "(") || splitsRow(body[:start], inner) {
			continue
		}
		l := Parse(inner)
		if l.Name == "" && l.Anchor == "" || strings.Contains(l.Name, "/") {
			continue
		}
		l.Start, l.End = at+start, at+end
		out = append(out, l)
	}
	return out
}

// Rename replaces the name of each link of text for which name answers, keeping the spaces around it, the #heading and
// the label. It returns the new text and the number of names replaced.
func Rename(text string, name func(Link) (string, bool)) (string, int) {
	var b strings.Builder
	last, n := 0, 0
	for _, l := range Find(text) {
		to, ok := name(l)
		if !ok {
			continue
		}
		from := l.Start + len("[[")
		part := text[from : l.End-len("]]")]
		if i := strings.IndexAny(part, "#|"); i >= 0 {
			// In a table the pipe is written \|.
			if part[i] == '|' {
				part = strings.TrimSuffix(part[:i], `\`)
			} else {
				part = part[:i]
			}
		}
		from += len(part) - len(strings.TrimLeftFunc(part, unicode.IsSpace))
		b.WriteString(text[last:from])
		b.WriteString(to)
		last, n = from+len(strings.TrimSpace(part)), n+1
	}
	b.WriteString(text[last:])
	return b.String(), n
}

// escaped reports whether the text before a link ends with ! or with an odd number of \.
func escaped(before string) bool {
	return strings.HasSuffix(before, "!") || (len(before)-len(strings.TrimRight(before, `\`)))%2 == 1
}

// splitsRow reports whether the link is on a line of a table and holds a | with no \ before it, which ends the cell.
func splitsRow(before, inner string) bool {
	line := before[strings.LastIndexByte(before, '\n')+1:]
	if !strings.HasPrefix(strings.TrimLeft(line, " \t>"), "|") {
		return false
	}
	return strings.Contains(strings.ReplaceAll(inner, `\|`, ""), "|")
}

// Resolve tells what a link's name opens, from the page the link is on, empty when it is on none. pages are the paths of
// the wiki's pages, keys the project's ticket keys and isTicket reports whether a code is a ticket's. A name is compared
// with a page's file name ignoring case, with a space and a hyphen as the same character. Of several pages, the one in
// from's folder wins, else the one with the fewest folders, else the first in path order.
func Resolve(name, from string, pages, keys []string, isTicket func(code string) bool) Result {
	if name == "" {
		return Result{Kind: KindHeading, Page: from}
	}
	if code := strings.ToUpper(name); isTicket(code) {
		return Result{Kind: KindTicket, Ticket: code}
	}
	var found []string
	for _, page := range pages {
		if Key(path.Base(page)) == Key(name) {
			found = append(found, page)
		}
	}
	if len(found) > 0 {
		elsewhere := func(page string) int {
			if from == "" || path.Dir(page) == path.Dir(from) {
				return 0
			}
			return 1
		}
		return Result{Kind: KindPage, Page: slices.MinFunc(found, func(a, b string) int {
			return cmp.Or(cmp.Compare(elsewhere(a), elsewhere(b)), cmp.Compare(strings.Count(a, "/"), strings.Count(b, "/")), cmp.Compare(a, b))
		})}
	}
	for _, key := range keys {
		number, ok := strings.CutPrefix(strings.ToUpper(name), strings.ToUpper(key)+"-")
		if ok && number != "" && strings.Trim(number, "0123456789") == "" {
			return Result{Kind: KindMissingTicket}
		}
	}
	return Result{Kind: KindMissingPage}
}

// Key is what two names of one page share: the name in lower case with each space as a hyphen.
func Key(name string) string { return strings.ReplaceAll(strings.ToLower(name), " ", "-") }

// Slug is the anchor of a heading: lower case, with only its letters, numbers, _ and -, and a - for each run of spaces.
func Slug(heading string) string {
	var b strings.Builder
	space := false
	for _, r := range strings.ToLower(strings.TrimSpace(heading)) {
		switch {
		case unicode.IsSpace(r):
			space = true
		case unicode.IsLetter(r) || unicode.IsNumber(r) || r == '_' || r == '-':
			if space {
				b.WriteByte('-')
				space = false
			}
			b.WriteRune(r)
		}
	}
	if space {
		b.WriteByte('-')
	}
	return b.String()
}
