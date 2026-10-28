// Package fail carries the error kinds that every interface maps to exit codes.
package fail

import (
	"errors"
	"strings"
)

type Kind string

const (
	Validation Kind = "validation"
	NotFound   Kind = "not_found"
	Conflict   Kind = "conflict"
	LockBusy   Kind = "lock_busy"
	Stale      Kind = "stale"
	Internal   Kind = "internal"
)

// Error is an error a user can act on: a kind, a message and an optional hint.
type Error struct {
	Kind    Kind
	Message string
	Hint    string
}

func (e *Error) Error() string { return e.Message }

func New(kind Kind, message, hint string) *Error {
	return &Error{Kind: kind, Message: message, Hint: hint}
}

// As returns err as an *Error, treating any other error as Internal.
func As(err error) *Error {
	var e *Error
	if errors.As(err, &e) {
		return e
	}
	return &Error{Kind: Internal, Message: err.Error()}
}

// ExitCode is the process exit code for err.
func ExitCode(err error) int {
	switch As(err).Kind {
	case Validation, NotFound:
		return 2
	case Conflict:
		return 3
	case LockBusy:
		return 4
	}
	return 1
}

// Suggest returns "did you mean X?" for the option nearest to value, or "" when none is within three edits.
func Suggest(value string, options []string) string {
	best, bestDistance := "", 4
	for _, option := range options {
		if d := distance(strings.ToLower(value), strings.ToLower(option)); d < bestDistance {
			best, bestDistance = option, d
		}
	}
	if best == "" {
		return ""
	}
	return "did you mean " + best + "?"
}

// distance is the Levenshtein edit distance between a and b.
func distance(a, b string) int {
	ra, rb := []rune(a), []rune(b)
	prev := make([]int, len(rb)+1)
	for j := range prev {
		prev[j] = j
	}
	for i := 1; i <= len(ra); i++ {
		cur := make([]int, len(rb)+1)
		cur[0] = i
		for j := 1; j <= len(rb); j++ {
			cost := 1
			if ra[i-1] == rb[j-1] {
				cost = 0
			}
			cur[j] = min(prev[j]+1, cur[j-1]+1, prev[j-1]+cost)
		}
		prev = cur
	}
	return prev[len(rb)]
}
