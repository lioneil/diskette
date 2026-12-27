package domain

import (
	"bytes"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// MaxImage is the size in bytes of the largest image a ticket takes.
const MaxImage = 10 << 20

var (
	imageExtensions = map[string]string{"image/png": ".png", "image/jpeg": ".jpg", "image/gif": ".gif", "image/webp": ".webp"}
	// imageNamePattern matches the names Attach gives. A name that matches has no folder in it.
	imageNamePattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*\.(png|jpg|gif|webp|svg)$`)
	usableName       = regexp.MustCompile(`[a-z0-9]`)
	// A code span and an HTML tag bind tighter than an image, so a backtick or a < in the text would break it apart.
	altEscaper = strings.NewReplacer(`\`, `\\`, `[`, `\[`, `]`, `\]`, "`", "\\`", `<`, `\<`, "\r\n", " ", "\n", " ", "\r", " ")
	// knownExtensions are the endings cut from a sender's file name. Any other text after a dot belongs to the name.
	knownExtensions = map[string]bool{".png": true, ".jpg": true, ".jpeg": true, ".jpe": true, ".jfif": true, ".gif": true, ".webp": true, ".svg": true}
	// reservedName matches the file names Windows keeps for its devices, with any extension.
	reservedName = regexp.MustCompile(`^(con|prn|aux|nul|com[1-9]|lpt[1-9])$`)
)

// Attach writes data as an image in the images folder of the ticket. name is what the sender calls the file: it gives
// the file name and the alternative text, while the extension comes from the content. A file is never replaced.
func (s *Service) Attach(code, name string, data []byte) (api.Image, error) {
	var out api.Image
	// Only the last segment counts, so that a name cannot choose a folder. A sender on Windows separates with \.
	name = name[strings.LastIndexAny(name, `/\`)+1:]
	// A refusal starts with the name, so a file sent without one is called "the file".
	subject := name
	if subject == "" {
		subject = "the file"
	}
	if len(data) > MaxImage {
		return out, tooLarge(subject)
	}
	ext := imageExtension(data)
	if ext == "" {
		return out, fail.New(fail.Validation, subject+" is not an image Diskette can show", "use a PNG, JPEG, GIF, WebP or SVG image")
	}
	err := s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		alt := name
		if e := filepath.Ext(name); knownExtensions[strings.ToLower(e)] {
			alt = strings.TrimSuffix(name, e)
		}
		base := store.Slug(alt)
		// The slug of a name with nothing usable in it is a fixed word, which a file may really be called.
		if !usableName.MatchString(strings.ToLower(alt)) {
			base = "image-" + s.Now().Format("20060102-150405")
			alt = base
		}
		if reservedName.MatchString(base) {
			base = "image-" + base
		}
		dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "images")
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		file := base + ext
		for n := 2; ; n++ {
			if _, err := os.Lstat(filepath.Join(dir, file)); errors.Is(err, fs.ErrNotExist) {
				break
			} else if err != nil {
				return err
			}
			file = fmt.Sprintf("%s-%d%s", base, n, ext)
		}
		path := filepath.Join(dir, file)
		if _, err := store.Write(path, data, ""); err != nil {
			return err
		}
		link := "![" + altEscaper.Replace(alt) + "]("
		out = api.Image{Name: file, Path: s.rel(path), Markdown: link + "images/" + file + ")", CommentMarkdown: link + "../images/" + file + ")"}
		return nil
	})
	return out, err
}

// ReadImage reads the image file at path for Attach. It refuses what is no regular file, and a file over the limit
// from its size, so that neither is read.
func ReadImage(path string) ([]byte, error) {
	info, err := os.Stat(path)
	if errors.Is(err, fs.ErrNotExist) {
		return nil, fail.New(fail.NotFound, "no file "+path, "")
	}
	if err != nil {
		return nil, err
	}
	// A device or a pipe reports no size and may never end.
	if !info.Mode().IsRegular() {
		return nil, fail.New(fail.Validation, path+" is not a file", "name an image file")
	}
	if info.Size() > MaxImage {
		return nil, tooLarge(filepath.Base(path))
	}
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	// The file may have grown since its size was read. One byte over the limit is enough for Attach to refuse it.
	return io.ReadAll(io.LimitReader(f, MaxImage+1))
}

// tooLarge is the refusal of a file over MaxImage.
func tooLarge(subject string) error {
	return fail.New(fail.Validation, subject+" is over 10 MB", "an image can be up to 10 MB")
}

// RemoveImage removes one image of the ticket, and the images folder when that was the last file in it. It refuses an
// image that a Markdown file of the ticket still links.
func (s *Service) RemoveImage(code, name string) error {
	return s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		notFound := fail.New(fail.NotFound, fmt.Sprintf("%s has no image %s", t.Code, name), "")
		if !imageNamePattern.MatchString(name) {
			return notFound
		}
		folder := filepath.Dir(s.abs(t.Path))
		path := filepath.Join(folder, "images", name)
		if _, err := os.Lstat(path); errors.Is(err, fs.ErrNotExist) {
			return notFound
		} else if err != nil {
			return err
		}
		user, err := markdownNaming(folder, "images/"+name)
		if err != nil {
			return err
		}
		if user != "" {
			return fail.New(fail.Conflict, name+" is used in "+user, "take it out of the text first")
		}
		if err := os.Remove(path); err != nil {
			return err
		}
		// Removing a folder that still holds a file fails, which is what keeps it.
		_ = os.Remove(filepath.Dir(path))
		return nil
	})
}

// markdownNaming returns the name of the first Markdown file under dir that contains text, or "" when none does.
func markdownNaming(dir, text string) (string, error) {
	var name string
	err := filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(path, ".md") {
			return err
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		if bytes.Contains(data, []byte(text)) {
			name = d.Name()
			return fs.SkipAll
		}
		return nil
	})
	return name, err
}

// imageExtension returns the extension of the image type data holds, or "" when it is no type a ticket takes.
func imageExtension(data []byte) string {
	if ext := imageExtensions[http.DetectContentType(data)]; ext != "" {
		return ext
	}
	if isSVG(data) {
		return ".svg"
	}
	return ""
}

// isSVG reports whether data is an XML document whose first element is svg. DetectContentType does not know SVG.
func isSVG(data []byte) bool {
	d := xml.NewDecoder(bytes.NewReader(bytes.TrimPrefix(data, []byte("\ufeff"))))
	// A strict decoder fails on an entity a doctype declares, which older drawing programs use. Loose, it keeps the text.
	d.Strict = false
	// Only the tags up to the first element are read, which are ASCII in the other encodings a drawing program declares.
	d.CharsetReader = func(_ string, r io.Reader) (io.Reader, error) { return r, nil }
	for {
		token, err := d.Token()
		if err != nil {
			return false
		}
		switch t := token.(type) {
		case xml.StartElement:
			return strings.EqualFold(t.Name.Local, "svg")
		case xml.CharData:
			if len(bytes.TrimSpace(t)) > 0 {
				return false
			}
		}
	}
}
