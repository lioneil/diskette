package store

import (
	"strings"
	"time"
)

// CommentID names a comment by its time, to the second, and its author, such as 20261028-151000-ada.
func CommentID(when time.Time, handle string) string {
	return when.Format("20060102-150405") + "-" + handle
}

// CommentFileName is the file of comment id in a ticket's comments folder.
func CommentFileName(code, id string) string { return code + "-comment-" + id + ".md" }

// DocFileName is a document of kind in a ticket's folder, named with the ticket file's slug.
func DocFileName(code, kind, slug string) string { return code + "-" + kind + "-" + slug + ".md" }

// DocKind returns the kind of a file named <code>-<kind>-<slug>.md, or false when name is not one.
func DocKind(code, name string) (string, bool) {
	rest, ok := strings.CutPrefix(name, code+"-")
	if !ok || !strings.HasSuffix(rest, ".md") {
		return "", false
	}
	kind, slug, ok := strings.Cut(strings.TrimSuffix(rest, ".md"), "-")
	if !ok || kind == "" || slug == "" {
		return "", false
	}
	return kind, true
}
