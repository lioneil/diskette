package domain

import (
	"regexp"
	"strings"
)

var (
	// Fenced code blocks, inline code spans and HTML comments, whose text is never rendered as an image.
	coverFences = []*regexp.Regexp{
		regexp.MustCompile("(?ms)^[ \t]*```.*?^[ \t]*```[^\n]*$"),
		regexp.MustCompile("(?ms)^[ \t]*~~~.*?^[ \t]*~~~[^\n]*$"),
	}
	coverCode    = regexp.MustCompile("`[^`\n]*`")
	coverComment = regexp.MustCompile(`(?s)<!--.*?-->`)
	// A Markdown image, ![alt](src "title") or ![alt](<src>), and an HTML img tag.
	coverMarkdown = regexp.MustCompile(`!\[[^\]]*\]\(\s*(?:<([^>\n]+)>|([^)\s]+))`)
	coverHTML     = regexp.MustCompile(`(?i)<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')`)
)

// cover returns the source of the first image in a ticket's body, as written there, or "" when it has none.
func cover(body string) string {
	text := body
	for _, fence := range coverFences {
		text = fence.ReplaceAllString(text, "")
	}
	text = coverComment.ReplaceAllString(text, "")
	text = coverCode.ReplaceAllString(text, "")
	src, at := "", -1
	if m := coverMarkdown.FindStringSubmatchIndex(text); m != nil {
		src, at = coverSource(text, m), m[0]
	}
	if m := coverHTML.FindStringSubmatchIndex(text); m != nil && (at == -1 || m[0] < at) {
		src = coverSource(text, m)
	}
	return strings.TrimSpace(src)
}

// coverSource returns the first of the two capture groups in m that matched.
func coverSource(text string, m []int) string {
	if m[2] != -1 {
		return text[m[2]:m[3]]
	}
	return text[m[4]:m[5]]
}
