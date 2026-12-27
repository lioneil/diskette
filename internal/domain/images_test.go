package domain

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

var pngData = []byte("\x89PNG\r\n\x1a\nfirst")

// imageTicket returns a new ticket's code and its folder.
func imageTicket(t *testing.T, s *Service) (string, string) {
	t.Helper()
	ticket, err := s.Create(NewTicket{Title: "A"})
	if err != nil {
		t.Fatal(err)
	}
	return ticket.Code, filepath.Dir(s.abs(ticket.Path))
}

func TestAttachTakesTheTypeFromTheContent(t *testing.T) {
	s := setup(t)
	code, _ := imageTicket(t, s)
	for _, c := range []struct{ name, data, want string }{
		{"a.txt", string(pngData), "a-txt.png"},
		{"b.png", "\xff\xd8\xff\xe0", "b.jpg"},
		{"c.png", "GIF89a", "c.gif"},
		{"d.png", "RIFF\x00\x00\x00\x00WEBPVP8 ", "d.webp"},
		{"e.png", "\ufeff<?xml version=\"1.0\" encoding=\"ISO-8859-1\"?>\n<!-- drawn -->\n<!DOCTYPE svg>\n<SVG/>", "e.svg"},
		{`C:\shots/Untitled.png`, string(pngData), "untitled.png"},
		{"ai.svg", "<?xml version=\"1.0\"?>\n<!DOCTYPE svg PUBLIC \"-//W3C//DTD SVG 1.1//EN\" \"x.dtd\" [\n<!ENTITY ns_svg \"http://www.w3.org/2000/svg\">\n]>\n<svg xmlns=\"&ns_svg;\" width=\"1\"/>\n", "ai.svg"},
	} {
		image, err := s.Attach(code, c.name, []byte(c.data))
		if err != nil || image.Name != c.want {
			t.Errorf("%q: %+v %v, want %s", c.name, image, err, c.want)
			continue
		}
		if got, err := os.ReadFile(s.abs(image.Path)); err != nil || string(got) != c.data {
			t.Errorf("%q: file holds %q %v", c.name, got, err)
		}
	}
}

func TestAttachRefusesWhatIsNotAnImage(t *testing.T) {
	s := setup(t)
	code, folder := imageTicket(t, s)
	const kind, kindHint = "scan.png is not an image Diskette can show", "use a PNG, JPEG, GIF, WebP or SVG image"
	for _, c := range []struct {
		data          []byte
		message, hint string
	}{
		{[]byte("%PDF-1.7\n"), kind, kindHint},
		{nil, kind, kindHint},
		{[]byte("<html><svg/></html>"), kind, kindHint},
		{[]byte("see <svg/>"), kind, kindHint},
		{append(bytes.Clone(pngData), make([]byte, MaxImage+1-len(pngData))...), "scan.png is over 10 MB", "an image can be up to 10 MB"},
	} {
		_, err := s.Attach(code, "scan.png", c.data)
		if err == nil || *fail.As(err) != *fail.New(fail.Validation, c.message, c.hint) {
			t.Errorf("%.20q: %v", c.data, err)
		}
	}
	for _, c := range []struct {
		data    []byte
		message string
	}{
		{[]byte("%PDF-1.7\n"), "the file is not an image Diskette can show"},
		{make([]byte, MaxImage+1), "the file is over 10 MB"},
	} {
		if _, err := s.Attach(code, "", c.data); err == nil || fail.As(err).Message != c.message {
			t.Errorf("no name: %v, want %s", err, c.message)
		}
	}
	if _, err := os.Stat(filepath.Join(folder, "images")); !os.IsNotExist(err) {
		t.Errorf("images folder: %v", err)
	}
}

func TestAttachNamesTheFileWithoutReplacingOne(t *testing.T) {
	s := setup(t)
	code, folder := imageTicket(t, s)
	first, err := s.Attach(code, "Login.png", pngData)
	if err != nil || first.Name != "login.png" || first.Markdown != "![Login](images/login.png)" || first.CommentMarkdown != "![Login](../images/login.png)" {
		t.Fatalf("first: %+v %v", first, err)
	}
	if second, err := s.Attach(code, "login.png", []byte("GIF89a")); err != nil || second.Name != "login.gif" {
		t.Errorf("other type: %+v %v", second, err)
	}
	second, err := s.Attach(code, "login.png", []byte("\x89PNG\r\n\x1a\nsecond"))
	if err != nil || second.Name != "login-2.png" {
		t.Fatalf("second: %+v %v", second, err)
	}
	if got, err := os.ReadFile(filepath.Join(folder, "images", "login.png")); err != nil || !bytes.Equal(got, pngData) {
		t.Errorf("first file: %q %v", got, err)
	}
	dated, err := s.Attach(code, "截图.png", pngData)
	if err != nil || dated.Name != "image-20261027-140200.png" || dated.Markdown != "![image-20261027-140200](images/image-20261027-140200.png)" {
		t.Errorf("no usable name: %+v %v", dated, err)
	}
	marked, err := s.Attach(code, "a [b]\nc.png", pngData)
	if err != nil || marked.Markdown != `![a \[b\] c](images/a-b-c.png)` {
		t.Errorf("alternative text: %+v %v", marked, err)
	}
	ticked, err := s.Attach(code, "it`s <b>.png", pngData)
	if err != nil || ticked.Markdown != "![it\\`s \\<b>](images/it-s-b.png)" {
		t.Errorf("backtick and angle bracket: %+v %v", ticked, err)
	}
	for _, c := range []struct{ name, want string }{
		{"v1.2 release", "![v1.2 release](images/v1-2-release.png)"},
		{"shot.png", "![shot](images/shot.png)"},
		{"Shot.JPEG", "![Shot](images/shot-2.png)"},
		{"shot.jpg", "![shot](images/shot-3.png)"},
		{"shot.jpe", "![shot](images/shot-4.png)"},
		{"shot.jfif", "![shot](images/shot-5.png)"},
		{"shot.gif", "![shot](images/shot-6.png)"},
		{"shot.webp", "![shot](images/shot-7.png)"},
		{"shot.Svg", "![shot](images/shot-8.png)"},
		{"con.png", "![con](images/image-con.png)"},
		{"PRN", "![PRN](images/image-prn.png)"},
		{"aux.png", "![aux](images/image-aux.png)"},
		{"nul.png", "![nul](images/image-nul.png)"},
		{"com1.png", "![com1](images/image-com1.png)"},
		{"lpt9.png", "![lpt9](images/image-lpt9.png)"},
		{"com10.png", "![com10](images/com10.png)"},
		{"console.png", "![console](images/console.png)"},
	} {
		if image, err := s.Attach(code, c.name, pngData); err != nil || image.Markdown != c.want {
			t.Errorf("%q: %+v %v, want %s", c.name, image, err, c.want)
		}
	}
}

func TestRemoveImageKeepsAnImageATextNames(t *testing.T) {
	s := setup(t)
	code, folder := imageTicket(t, s)
	if _, err := s.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	used, err := s.Attach(code, "used.png", pngData)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Attach(code, "spare.png", pngData); err != nil {
		t.Fatal(err)
	}
	comment, err := s.Comment(code, used.CommentMarkdown)
	if err != nil {
		t.Fatal(err)
	}
	err = s.RemoveImage(code, "used.png")
	want := "used.png is used in " + filepath.Base(comment.Path)
	if err == nil || *fail.As(err) != *fail.New(fail.Conflict, want, "take it out of the text first") {
		t.Errorf("used: %v", err)
	}
	outside := filepath.Join(filepath.Dir(folder), "x.png")
	if err := os.WriteFile(outside, pngData, 0o644); err != nil {
		t.Fatal(err)
	}
	ticket, err := s.Get(code)
	if err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"../../x.png", "../" + filepath.Base(ticket.Path), "missing.png"} {
		err := s.RemoveImage(code, name)
		if err == nil || *fail.As(err) != *fail.New(fail.NotFound, code+" has no image "+name, "") {
			t.Errorf("%s: %v", name, err)
		}
	}
	for _, path := range []string{outside, s.abs(ticket.Path), s.abs(used.Path)} {
		if _, err := os.Stat(path); err != nil {
			t.Error(err)
		}
	}
	if err := s.RemoveImage(code, "spare.png"); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(s.abs(used.Path)); err != nil {
		t.Errorf("folder with a file left: %v", err)
	}
	if err := s.DeleteComment(code, comment.ID); err != nil {
		t.Fatal(err)
	}
	if err := s.RemoveImage(code, "used.png"); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(folder, "images")); !os.IsNotExist(err) {
		t.Errorf("images folder: %v", err)
	}
}
