package cli

import (
	"bytes"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/userdb"
)

// isolate points the user's config folder at a temp folder so no test touches the real one.
func isolate(t *testing.T) string {
	t.Helper()
	home := t.TempDir()
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, "config"))
	t.Setenv("AppData", filepath.Join(home, "config"))
	t.Setenv("HOME", home)
	return home
}

func TestTokenLookupNeverCreatesTheDatabase(t *testing.T) {
	isolate(t)
	path, err := userdb.Path()
	if err != nil {
		t.Fatal(err)
	}
	if handle, ok, err := tokenLookup("/board", io.Discard)("dsk_garbage"); handle != "" || ok || err != nil {
		t.Errorf("lookup: %q %v %v", handle, ok, err)
	}
	if _, err := os.Stat(path); !os.IsNotExist(err) {
		t.Errorf("the lookup created %s: %v", path, err)
	}
}

func TestTokenLookupFindsATokenInItsProjectOnly(t *testing.T) {
	isolate(t)
	path, err := userdb.Path()
	if err != nil {
		t.Fatal(err)
	}
	db, err := userdb.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	token, err := db.Token("/board", "claude", false)
	db.Close()
	if err != nil {
		t.Fatal(err)
	}
	if handle, ok, err := tokenLookup("/board", io.Discard)(token); handle != "claude" || !ok || err != nil {
		t.Errorf("same project: %q %v %v", handle, ok, err)
	}
	if handle, ok, err := tokenLookup("/other", io.Discard)(token); handle != "" || ok || err != nil {
		t.Errorf("other project: %q %v %v", handle, ok, err)
	}
}

func TestTokenLookupKeepsThePathOutOfItsError(t *testing.T) {
	home := isolate(t)
	path, err := userdb.Path()
	if err != nil {
		t.Fatal(err)
	}
	// A folder where the database file belongs exists but cannot be opened.
	if err := os.MkdirAll(path, 0o700); err != nil {
		t.Fatal(err)
	}
	var logged bytes.Buffer
	_, _, err = tokenLookup("/board", &logged)("dsk_x")
	if err == nil {
		t.Fatal("no error")
	}
	if err.Error() != "could not check the MCP token" || strings.Contains(err.Error(), home) {
		t.Errorf("error: %q", err)
	}
	if !strings.Contains(logged.String(), "could not check a token") {
		t.Errorf("log: %q", logged.String())
	}
}
