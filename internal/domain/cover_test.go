package domain

import "testing"

func TestCover(t *testing.T) {
	cases := []struct {
		name, body, want string
	}{
		{"none", "Just text.\n", ""},
		{"markdown", "Intro.\n\n![Mockup](assets/mock.png)\n", "assets/mock.png"},
		{"title", `![a](shot.png "The shot")`, "shot.png"},
		{"angle brackets", "![a](<my shot.png>)", "my shot.png"},
		{"url", "![a](https://example.com/a.png)", "https://example.com/a.png"},
		{"html", `<p><img alt="x" src="pic.jpg"></p>`, "pic.jpg"},
		{"html single quotes", `<IMG SRC='pic.jpg'>`, "pic.jpg"},
		{"first of both", "<img src=\"first.png\">\n\n![b](second.png)", "first.png"},
		{"markdown before html", "![b](first.png)\n\n<img src=\"second.png\">", "first.png"},
		{"fenced code skipped", "```\n![a](code.png)\n```\n\n![b](real.png)", "real.png"},
		{"tilde fence skipped", "~~~md\n![a](code.png)\n~~~\n![b](real.png)", "real.png"},
		{"inline code skipped", "Use `![a](code.png)` then ![b](real.png)", "real.png"},
		{"comment skipped", "<!-- ![a](hint.png) -->\n![b](real.png)", "real.png"},
		{"link is not an image", "[a](page.png)", ""},
	}
	for _, c := range cases {
		if got := cover(c.body); got != c.want {
			t.Errorf("%s: cover = %q, want %q", c.name, got, c.want)
		}
	}
}
