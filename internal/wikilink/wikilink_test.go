package wikilink

import (
	"encoding/json"
	"os"
	"slices"
	"strings"
	"testing"
)

// The cases are shared with the board's resolver, so both give the same answers.
func TestCases(t *testing.T) {
	data, err := os.ReadFile("testdata/cases.json")
	if err != nil {
		t.Fatal(err)
	}
	var cases struct {
		Find []struct {
			Text  string
			Links []string
		}
		Resolve []struct {
			Inner, From          string
			Pages, Tickets, Keys []string
			Want                 struct{ Kind, Page, Ticket, Anchor, Label string }
		}
	}
	if err := json.Unmarshal(data, &cases); err != nil {
		t.Fatal(err)
	}
	if len(cases.Find) == 0 || len(cases.Resolve) == 0 {
		t.Fatal("no cases")
	}
	for _, c := range cases.Find {
		got := []string{}
		for _, l := range Find(c.Text) {
			got = append(got, strings.ReplaceAll(c.Text[l.Start+2:l.End-2], `\|`, "|"))
		}
		if !slices.Equal(got, c.Links) {
			t.Errorf("Find(%q) = %q, want %q", c.Text, got, c.Links)
		}
	}
	for _, c := range cases.Resolve {
		l := Parse(c.Inner)
		r := Resolve(l.Name, c.From, c.Pages, c.Keys, func(code string) bool { return slices.Contains(c.Tickets, code) })
		got := c.Want
		got.Kind, got.Page, got.Ticket, got.Anchor, got.Label = r.Kind, r.Page, r.Ticket, l.Anchor, l.Label
		if got != c.Want {
			t.Errorf("%q from %q = %+v, want %+v", c.Inner, c.From, got, c.Want)
		}
	}
}
