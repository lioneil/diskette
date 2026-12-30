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

// Link is the target of an inline link or image, [text](target) or ![alt](target), or of a reference definition,
// [label]: target. Start and End are the byte offsets of the target in the text, inside any <> around it, so
// text[Start:End] == Target. Open and Close are the offsets of the whole link, from its [ (or the ! of an image) to
// just after its ), and Text is what is between the brackets; Open is -1 when no [ opens the link in the same
// paragraph. A definition has no words of its own to stand for it, so its Open is -1, its Text is empty and its Close
// is just after its target.
type Link struct {
	Start, End  int
	Open, Close int
	Target      string
	Text        string
}

var scheme = regexp.MustCompile(`^[A-Za-z][A-Za-z0-9+.-]*:`)

// definition is the start of a reference definition, whose label is not that of a footnote, such as [^1].
var definition = regexp.MustCompile(`(?m)^ {0,3}(\[)(?:[^\[\]\\\n^]|\\.)(?:[^\[\]\\\n]|\\.)*\]:`)

// The characters of a path that would be read as its end, as an escape or as the end of the link.
var escapes = strings.NewReplacer("%", "%25", "#", "%23", "?", "%3F", "(", "%28", ")", "%29", "<", "%3C", ">", "%3E")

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
	for _, h := range headings(text) {
		if h.level == 1 {
			return h.text
		}
	}
	return ""
}

// Retitle replaces the title of text, as Title finds it, and keeps everything else as written. A text with no title is
// returned as it is.
func Retitle(text, title string) string {
	for _, h := range headings(text) {
		if h.level != 1 {
			continue
		}
		lines := strings.SplitAfter(text, "\n")
		mark := strings.Index(lines[h.line], "#") + 1
		lines[h.line] = lines[h.line][:mark] + strings.Replace(lines[h.line][mark:], h.text, title, 1)
		return strings.Join(lines, "")
	}
	return text
}

// Headings lists the text of each heading of any level, found as Title finds the title.
func Headings(text string) []string {
	var out []string
	for _, h := range headings(text) {
		out = append(out, h.text)
	}
	return out
}

// heading is a heading written with #: its text, its level and the index of its line.
type heading struct {
	text        string
	level, line int
}

// headings lists the headings of text that have a text, outside frontmatter, code and HTML comments.
func headings(text string) []heading {
	text = strings.ReplaceAll(strings.TrimPrefix(text, "\ufeff"), "\r\n", "\n")
	lines := strings.Count(text, "\n")
	if d, err := store.Parse([]byte(text)); err == nil {
		text = d.Body
	}
	// The frontmatter's lines come before those of the body.
	before := lines - strings.Count(text, "\n")
	code := CodeRanges(text)
	var out []heading
	start := 0
	for i, line := range strings.SplitAfter(text, "\n") {
		at := start
		start += len(line)
		marked := strings.TrimLeft(line, " ")
		rest := strings.TrimLeft(marked, "#")
		level := len(marked) - len(rest)
		if len(line)-len(marked) > 3 || level < 1 || level > 6 || inside(code, at) {
			continue
		}
		if rest == "" || (rest[0] != ' ' && rest[0] != '\t') {
			continue
		}
		rest = strings.TrimRight(rest, " \t\n")
		// A run of # closes the heading only after a space, so "# C#" keeps its own.
		if open := strings.TrimRight(rest, "#"); strings.HasSuffix(open, " ") || strings.HasSuffix(open, "\t") {
			rest = open
		}
		if name := strings.TrimSpace(rest); name != "" {
			out = append(out, heading{name, level, before + i})
		}
	}
	return out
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
	out = append(out, definitions(text, code)...)
	sort.Slice(out, func(i, j int) bool { return out[i].Start < out[j].Start })
	return out
}

// definitions lists the targets of the reference definitions of text outside code. A definition cannot interrupt a
// paragraph, so a line in the middle of one is none.
func definitions(text string, code [][2]int) []Link {
	var out []Link
	// The offset of the line after the last definition.
	follows := 0
	for _, m := range definition.FindAllStringSubmatchIndex(text, -1) {
		start := m[0]
		if inside(code, m[2]) {
			continue
		}
		if start > 0 && start != follows {
			before := strings.LastIndexByte(text[:start-1], '\n') + 1
			line := strings.TrimSpace(text[before:start])
			if line != "" && line != "---" && !strings.HasPrefix(line, "#") && !strings.HasSuffix(line, "-->") && !inside(code, before) {
				continue
			}
		}
		l, end, ok := defined(text, m[1])
		// A target holding ]( is read as the inline link inside it, so that no two targets overlap.
		if !ok || strings.Contains(l.Target, "](") {
			continue
		}
		out = append(out, l)
		follows = len(text)
		if i := strings.IndexByte(text[end:], '\n'); i >= 0 {
			follows = end + i + 1
		}
	}
	return out
}

// defined reads what follows the colon of a definition at i: the target, then perhaps a title, then the end of the line.
// It also returns where the definition ends.
func defined(text string, i int) (Link, int, bool) {
	l := Link{Open: -1, Start: space(text, i)}
	end := l.Start
	if end < len(text) && text[end] == '<' {
		close := strings.IndexAny(text[end+1:], ">\n")
		if close < 0 || text[end+1+close] != '>' {
			return l, 0, false
		}
		l.Start, l.End = end+1, end+1+close
		end = l.End + 1
	} else {
		for end < len(text) && !strings.ContainsRune(" \t\r\n", rune(text[end])) {
			end++
		}
		l.End = end
	}
	if l.End == l.Start {
		return l, 0, false
	}
	l.Target, l.Close = text[l.Start:l.End], end
	// The title may be on the next line. Text there that is no whole title belongs to what follows.
	if next := space(text, end); next > end {
		if after, ok := title(text, next); ok && endsLine(text, after) {
			return l, after, true
		}
	}
	return l, end, endsLine(text, end)
}

// endsLine reports whether only spaces are left on the line from i.
func endsLine(text string, i int) bool {
	rest, _, _ := strings.Cut(text[i:], "\n")
	return strings.TrimSpace(rest) == ""
}

// space returns where the next thing starts after i: past spaces, tabs and at most one line ending.
func space(text string, i int) int {
	broken := false
	for i < len(text) {
		switch {
		case text[i] == ' ' || text[i] == '\t' || strings.HasPrefix(text[i:], "\r\n"):
		case text[i] == '\n' && !broken:
			broken = true
		default:
			return i
		}
		i++
	}
	return i
}

// title reads the title that starts at i, between quotes or parentheses with no blank line in it, and returns where it
// ends.
func title(text string, i int) (int, bool) {
	if i >= len(text) || !strings.ContainsRune(`"'(`, rune(text[i])) {
		return 0, false
	}
	mark := text[i]
	if mark == '(' {
		mark = ')'
	}
	n := strings.IndexByte(text[i+1:], mark)
	if n < 0 {
		return 0, false
	}
	for j := i; j < i+1+n; j++ {
		if blankLine(text[j:]) {
			return 0, false
		}
	}
	return i + n + 2, true
}

// blankLine reports whether text starts with the line ending of one line and then a blank one, which ends a paragraph.
func blankLine(text string) bool {
	return strings.HasPrefix(text, "\n\n") || strings.HasPrefix(text, "\n\r\n")
}

// opening finds the [ that the ] at close ends, nested brackets counted, within the paragraph, and steps back onto the
// ! of an image. It returns -1 when there is none.
func opening(text string, close int) int {
	depth := 0
	for j := close - 1; j >= 0 && !blankLine(text[j:]); j-- {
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
	i = space(text, i)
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
		for end < len(text) && !strings.ContainsRune(" \t\r\n", rune(text[end])) {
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
	gap := end
	end = space(text, end)
	// A title in parentheses needs a space before it, or it would be part of the target.
	if end < len(text) && (text[end] == '"' || text[end] == '\'' || text[end] == '(' && end > gap) {
		close, ok := title(text, end)
		if !ok {
			return l, false
		}
		end = space(text, close)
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
		for j := i + n; j < to && !blankLine(text[j:]); {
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
// percent-encoded, and else between < and >, so it stays a link. A #, ?, %, parenthesis, < or > that a folder or file
// name adds to a target is percent-encoded. It reports whether anything changed.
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
		// The names read from the disk are encoded, and a path kept from the target stays as it was written.
		named := escapes.Replace(dest)
		if !ok {
			named = filepath.Join(escapes.Replace(oldDir), filepath.FromSlash(p))
		}
		rel, err := filepath.Rel(escapes.Replace(newDir), named)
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
// file's folder as it is written or percent-decoded, is a target or lies inside a target folder. Links are not indexed,
// so it reads the files on every call and the files stay the only source of truth. Moves of tickets, repairs and
// imports find the files to rewrite through it.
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
		paths := []string{p}
		if plain, err := url.PathUnescape(p); err == nil && plain != p {
			paths = append(paths, plain)
		}
		for _, written := range paths {
			path := filepath.Join(dir, filepath.FromSlash(written))
			for _, t := range targets {
				if path == t || strings.HasPrefix(path, t+string(filepath.Separator)) {
					return true
				}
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
