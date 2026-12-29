// Package mdlink finds and rewrites the relative links of Markdown files when files and folders move, and reads their
// titles.
package mdlink

import (
	"errors"
	"io/fs"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"github.com/lioneil/diskette/internal/store"
)

// Link is the target of an inline link or image, [text](target) or ![alt](target). Start and End are the byte
// offsets of the target in the text, inside any <> around it, so text[Start:End] == Target. Open and Close are the
// offsets of the whole link, from its [ (or the ! of an image) to just after its ), and Text is what is between the
// brackets; Open is -1 when no [ opens the link in the same paragraph.
type Link struct {
	Start, End  int
	Open, Close int
	Target      string
	Text        string
}

var scheme = regexp.MustCompile(`^[A-Za-z][A-Za-z0-9+.-]*:`)

// IsRelative reports whether a target names a path relative to the file: no URL scheme, and no leading / or #.
func IsRelative(target string) bool {
	return target != "" && !scheme.MatchString(target) && !strings.HasPrefix(target, "/") && !strings.HasPrefix(target, "#")
}

// Split cuts a target into its path and the #anchor or ?query after it, which keeps its # or ?.
func Split(target string) (string, string) {
	if i := strings.IndexAny(target, "#?"); i >= 0 {
		return target[:i], target[i:]
	}
	return target, ""
}

// Title is the text of the first level-one heading written with #, outside frontmatter, code and HTML comments, with its inline
// Markdown kept and without a closing run of #. A heading with no text is passed over, and a text with no other has no
// title.
func Title(text string) string {
	text = strings.ReplaceAll(strings.TrimPrefix(text, "\ufeff"), "\r\n", "\n")
	if d, err := store.Parse([]byte(text)); err == nil {
		text = d.Body
	}
	code := CodeRanges(text)
	start := 0
	for _, line := range strings.SplitAfter(text, "\n") {
		at := start
		start += len(line)
		heading := strings.TrimLeft(line, " ")
		if len(line)-len(heading) > 3 || inside(code, at) {
			continue
		}
		rest, ok := strings.CutPrefix(heading, "#")
		if !ok || rest == "" || (rest[0] != ' ' && rest[0] != '\t') {
			continue
		}
		rest = strings.TrimRight(rest, " \t\n")
		// A run of # closes the heading only after a space, so "# C#" keeps its own.
		if open := strings.TrimRight(rest, "#"); strings.HasSuffix(open, " ") || strings.HasSuffix(open, "\t") {
			rest = open
		}
		if title := strings.TrimSpace(rest); title != "" {
			return title
		}
	}
	return ""
}

// Section is the text under a heading, from the heading's line to the next heading. Name is the heading's text, empty
// for the text before the first heading.
type Section struct{ Name, Text string }

// Sections cuts text before each heading of level 1 to 3 written with #, outside code and HTML comments. A section
// with no text before the first heading is left out.
func Sections(text string) []Section {
	code := CodeRanges(text)
	var out []Section
	name, from, at := "", 0, 0
	cut := func(to int) {
		if from > 0 || strings.TrimSpace(text[from:to]) != "" {
			out = append(out, Section{name, text[from:to]})
		}
	}
	for _, line := range strings.SplitAfter(text, "\n") {
		start := at
		at += len(line)
		heading := strings.TrimLeft(line, " ")
		level := len(heading) - len(strings.TrimLeft(heading, "#"))
		if len(line)-len(heading) > 3 || level < 1 || level > 3 || inside(code, start) {
			continue
		}
		rest := strings.TrimRight(heading[level:], " \t\n")
		if rest != "" && rest[0] != ' ' && rest[0] != '\t' {
			continue
		}
		cut(start)
		// A run of # closes the heading only after a space.
		if open := strings.TrimRight(rest, "#"); strings.HasSuffix(open, " ") || strings.HasSuffix(open, "\t") {
			rest = open
		}
		name, from = strings.TrimSpace(rest), start
	}
	cut(len(text))
	return out
}

// Conflicted reports whether text holds the markers git writes around a merge conflict, outside code.
func Conflicted(text string) bool {
	code := CodeRanges(text)
	open, at := false, 0
	for _, line := range strings.SplitAfter(text, "\n") {
		start := at
		at += len(line)
		switch {
		case inside(code, start):
		case strings.HasPrefix(line, "<<<<<<< "):
			open = true
		case open && strings.HasPrefix(line, ">>>>>>> "):
			return true
		}
	}
	return false
}

// Find lists the link targets in text, in order, leaving out fenced code blocks and inline code spans.
func Find(text string) []Link {
	code := CodeRanges(text)
	var out []Link
	for i := 0; i+1 < len(text); i++ {
		if text[i] != ']' || text[i+1] != '(' || inside(code, i) {
			continue
		}
		if l, ok := destination(text, i+2); ok {
			l.Open = opening(text, i)
			if l.Open >= 0 {
				l.Text = text[l.Open+1 : i]
				if text[l.Open] == '!' {
					l.Text = text[l.Open+2 : i]
				}
			}
			out = append(out, l)
		}
	}
	return out
}

// opening finds the [ that the ] at close ends, nested brackets counted, within the paragraph, and steps back onto the
// ! of an image. It returns -1 when there is none.
func opening(text string, close int) int {
	depth := 0
	for j := close - 1; j >= 0 && !strings.HasPrefix(text[j:], "\n\n"); j-- {
		switch text[j] {
		case ']':
			depth++
		case '[':
			if depth > 0 {
				depth--
				continue
			}
			if j > 0 && text[j-1] == '!' {
				return j - 1
			}
			return j
		}
	}
	return -1
}

// destination reads the link destination that starts at i, just after "](", up to the closing ")".
func destination(text string, i int) (Link, bool) {
	for i < len(text) && text[i] == ' ' {
		i++
	}
	var l Link
	end := i
	if i < len(text) && text[i] == '<' {
		close := strings.IndexAny(text[i+1:], ">\n")
		if close < 0 || text[i+1+close] != '>' {
			return l, false
		}
		l = Link{Start: i + 1, End: i + 1 + close}
		end = i + close + 2
	} else {
		depth := 0
		for end < len(text) && !strings.ContainsRune(" \t\n", rune(text[end])) {
			if text[end] == '(' {
				depth++
			} else if text[end] == ')' {
				if depth == 0 {
					break
				}
				depth--
			}
			end++
		}
		l = Link{Start: i, End: end}
	}
	for end < len(text) && text[end] == ' ' {
		end++
	}
	if end < len(text) && (text[end] == '"' || text[end] == '\'') {
		close := strings.IndexByte(text[end+1:], text[end])
		if close < 0 {
			return l, false
		}
		end += close + 2
		for end < len(text) && text[end] == ' ' {
			end++
		}
	}
	if end >= len(text) || text[end] != ')' || l.End == l.Start {
		return l, false
	}
	l.Target, l.Close = text[l.Start:l.End], end+1
	return l, true
}

// CodeRanges lists the byte ranges of fenced code blocks, inline code spans and HTML comments, the text that holds no
// links. A fence is a line that starts, after any indentation, with three or more backticks or tildes, and it closes
// at a line holding only a run of the same character at least as long; an unclosed fence runs to the end of the text.
func CodeRanges(text string) [][2]int {
	var out [][2]int
	fence, fenceLen, fenceStart, prose := byte(0), 0, 0, 0
	for lineStart := 0; lineStart < len(text); {
		lineEnd := len(text)
		if i := strings.IndexByte(text[lineStart:], '\n'); i >= 0 {
			lineEnd = lineStart + i + 1
		}
		line := strings.TrimLeft(text[lineStart:lineEnd], " \t")
		switch {
		case fence != 0:
			if n := runLength(line, fence); n >= fenceLen && strings.TrimSpace(line[n:]) == "" {
				out = append(out, [2]int{fenceStart, lineEnd})
				fence, prose = 0, lineEnd
			}
		case fenceOpen(line):
			out = append(out, spans(text, prose, lineStart)...)
			fence, fenceLen, fenceStart = line[0], runLength(line, line[0]), lineStart
		}
		lineStart = lineEnd
	}
	if fence != 0 {
		return append(out, [2]int{fenceStart, len(text)})
	}
	return append(out, spans(text, prose, len(text))...)
}

// fenceOpen reports whether a line opens a fenced code block. A backtick fence's info string, the rest of the line,
// may not hold a backtick, so "```code``` text" is an inline code span rather than a fence.
func fenceOpen(line string) bool {
	if line == "" || (line[0] != '`' && line[0] != '~') {
		return false
	}
	n := runLength(line, line[0])
	return n >= 3 && (line[0] == '~' || !strings.Contains(line[n:], "`"))
}

// spans lists the inline code spans and the HTML comments in text[from:to]. A code span is a run of backticks closed
// by a run of the same length before the paragraph ends. A comment runs from <!-- to the next -->, over any lines.
// A run or an opener with no match is plain text.
func spans(text string, from, to int) [][2]int {
	var out [][2]int
	for i := from; i < to; {
		if strings.HasPrefix(text[i:to], "<!--") {
			if j := strings.Index(text[i+4:to], "-->"); j >= 0 {
				out = append(out, [2]int{i, i + 4 + j + 3})
				i += 4 + j + 3
				continue
			}
		}
		if text[i] != '`' {
			i++
			continue
		}
		n := runLength(text[i:to], '`')
		end := -1
		for j := i + n; j < to && !strings.HasPrefix(text[j:], "\n\n"); {
			if text[j] != '`' {
				j++
				continue
			}
			m := runLength(text[j:to], '`')
			if m == n {
				end = j + m
				break
			}
			j += m
		}
		if end < 0 {
			i += n
			continue
		}
		out = append(out, [2]int{i, end})
		i = end
	}
	return out
}

func runLength(s string, c byte) int {
	n := 0
	for n < len(s) && s[n] == c {
		n++
	}
	return n
}

func inside(ranges [][2]int, i int) bool {
	for _, r := range ranges {
		if i >= r[0] && i < r[1] {
			return true
		}
	}
	return false
}

// Rewrite rewrites the relative link targets of text, a file that moved from oldDir to newDir (the same folder when
// it stayed). Each target is resolved against oldDir, passed to mapPath, and written relative to newDir with its
// anchor kept. A target mapPath does not map keeps pointing at the same path. A percent-encoded target that maps only
// once decoded is mapped as the path it names. A new target with a space is written with %20 when the old one was
// percent-encoded, and else between < and >, so it stays a link. It reports whether anything changed.
func Rewrite(text, oldDir, newDir string, mapPath func(string) (string, bool)) (string, bool) {
	var b strings.Builder
	last, changed := 0, false
	for _, l := range Find(text) {
		if l.Start < last || !IsRelative(l.Target) {
			continue
		}
		p, anchor := Split(l.Target)
		if p == "" {
			continue
		}
		old := filepath.Join(oldDir, filepath.FromSlash(p))
		dest, ok := mapPath(old)
		plain, err := url.PathUnescape(p)
		encoded, decoded := err == nil && plain != p, false
		// The path as written is tried first, so a file whose name holds such an escape is still found.
		if !ok && encoded {
			if to, found := mapPath(filepath.Join(oldDir, filepath.FromSlash(plain))); found {
				dest, ok, p, decoded = to, true, plain, true
			}
		}
		if !ok {
			dest = old
		}
		if dest == filepath.Join(newDir, filepath.FromSlash(p)) {
			continue
		}
		rel, err := filepath.Rel(newDir, dest)
		if err != nil {
			continue
		}
		rel = filepath.ToSlash(rel)
		if strings.HasSuffix(p, "/") {
			rel += "/"
		}
		target := rel + anchor
		angled := l.Start > 0 && text[l.Start-1] == '<'
		switch {
		// Between < and > a space is allowed, so a target there that needed no decoding keeps its spaces.
		case encoded && (decoded || !angled):
			target = strings.ReplaceAll(rel, " ", "%20") + anchor
		case !angled && strings.Contains(rel, " "):
			target = "<" + target + ">"
		}
		b.WriteString(text[last:l.Start])
		b.WriteString(target)
		last, changed = l.End, true
	}
	if !changed {
		return text, false
	}
	b.WriteString(text[last:])
	return b.String(), true
}

// Unlink replaces each relative link of text, a file in dir, whose target path drop reports by its text: the link text
// of a link, the alt text of an image. It reports whether anything changed.
func Unlink(text, dir string, drop func(string) bool) (string, bool) {
	var b strings.Builder
	last := 0
	for _, l := range Find(text) {
		p, _ := Split(l.Target)
		if l.Open < last || !IsRelative(l.Target) || p == "" || !drop(filepath.Join(dir, filepath.FromSlash(p))) {
			continue
		}
		b.WriteString(text[last:l.Open])
		b.WriteString(l.Text)
		last = l.Close
	}
	if last == 0 {
		return text, false
	}
	b.WriteString(text[last:])
	return b.String(), true
}

// Moves maps the old absolute paths of moved files and folders to their new ones.
type Moves map[string]string

// Map returns where path is now: its own entry, else the same place inside its nearest moved folder.
func (m Moves) Map(path string) (string, bool) {
	if to, ok := m[path]; ok {
		return to, true
	}
	best := ""
	for from := range m {
		if len(from) > len(best) && strings.HasPrefix(path, from+string(filepath.Separator)) {
			best = from
		}
	}
	if best == "" {
		return "", false
	}
	return m[best] + path[len(best):], true
}

// Invert maps the new paths back to the old ones.
func (m Moves) Invert() Moves {
	out := Moves{}
	for from, to := range m {
		out[to] = from
	}
	return out
}

// Files lists every Markdown file under the given folders, once each, in path order. A missing folder is skipped.
func Files(roots ...string) ([]string, error) {
	seen := map[string]bool{}
	for _, root := range roots {
		err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				if errors.Is(err, fs.ErrNotExist) && path == root {
					return filepath.SkipDir
				}
				return err
			}
			if !d.IsDir() && strings.HasSuffix(d.Name(), ".md") {
				seen[path] = true
			}
			return nil
		})
		if err != nil {
			return nil, err
		}
	}
	out := make([]string, 0, len(seen))
	for path := range seen {
		out = append(out, path)
	}
	sort.Strings(out)
	return out, nil
}

// From lists the old paths, in order.
func (m Moves) From() []string {
	out := make([]string, 0, len(m))
	for from := range m {
		out = append(out, from)
	}
	sort.Strings(out)
	return out
}

// To lists the new paths, in order.
func (m Moves) To() []string {
	out := make([]string, 0, len(m))
	for _, to := range m {
		out = append(out, to)
	}
	sort.Strings(out)
	return out
}

// Sources lists the files among files that link into one of targets: a relative link whose path, resolved against the
// file's folder, is a target or lies inside a target folder. Links are not indexed, so it reads the files on every
// call and the files stay the only source of truth. Every link rewrite finds the files to rewrite through it.
func Sources(files, targets []string) ([]string, error) {
	var out []string
	for _, file := range files {
		data, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}
		if linksInto(string(data), filepath.Dir(file), targets) {
			out = append(out, file)
		}
	}
	return out, nil
}

func linksInto(text, dir string, targets []string) bool {
	for _, l := range Find(text) {
		p, _ := Split(l.Target)
		if !IsRelative(l.Target) || p == "" {
			continue
		}
		path := filepath.Join(dir, filepath.FromSlash(p))
		for _, t := range targets {
			if path == t || strings.HasPrefix(path, t+string(filepath.Separator)) {
				return true
			}
		}
	}
	return false
}

// Failure is a file whose links could not be rewritten.
type Failure struct {
	Path string
	Err  error
}

// RewriteFiles rewrites the links of each file for moves, which have already happened: a file that moved is listed at
// its new path and its links are resolved against its old folder. redirects, which may be nil, map further paths that
// no file was moved from, such as a ticket's file name under a column it is no longer in; they never tell where a file
// came from. A file listed twice is rewritten once. It returns the files it wrote and the ones it could not read or
// write, and carries on past a failure.
func RewriteFiles(files []string, moves, redirects Moves) ([]string, []Failure) {
	back, seen := moves.Invert(), map[string]bool{}
	mapPath := func(path string) (string, bool) {
		if to, ok := moves.Map(path); ok {
			return to, true
		}
		to, ok := redirects[path]
		return to, ok
	}
	var written []string
	var failed []Failure
	for _, path := range files {
		if seen[path] {
			continue
		}
		seen[path] = true
		data, err := os.ReadFile(path)
		if err != nil {
			failed = append(failed, Failure{path, err})
			continue
		}
		old := path
		if from, ok := back.Map(path); ok {
			old = from
		}
		text, changed := Rewrite(string(data), filepath.Dir(old), filepath.Dir(path), mapPath)
		if !changed {
			continue
		}
		if _, err := store.Write(path, []byte(text), store.HashBytes(data)); err != nil {
			failed = append(failed, Failure{path, err})
			continue
		}
		written = append(written, path)
	}
	return written, failed
}
