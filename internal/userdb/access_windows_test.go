//go:build windows

package userdb

import (
	"os"
	"testing"
	"unsafe"

	"golang.org/x/sys/windows"
)

// checkPrivate fails the test when path's access list grants anything to an account other than the current user, SYSTEM
// and Administrators. Windows keeps no Unix modes, so it ignores the mode.
func checkPrivate(t *testing.T, path string, _ os.FileMode) {
	t.Helper()
	user, err := windows.GetCurrentProcessToken().GetTokenUser()
	if err != nil {
		t.Fatal(err)
	}
	sd, err := windows.GetNamedSecurityInfo(path, windows.SE_FILE_OBJECT, windows.DACL_SECURITY_INFORMATION)
	if err != nil {
		t.Fatalf("%s: %v", path, err)
	}
	dacl, _, err := sd.DACL()
	if err != nil {
		t.Fatalf("%s: %v", path, err)
	}
	if dacl == nil {
		t.Fatalf("%s: no access list, so everyone has full access", path)
	}
	for i := range uint32(dacl.AceCount) {
		var ace *windows.ACCESS_ALLOWED_ACE
		if err := windows.GetAce(dacl, i, &ace); err != nil {
			t.Fatalf("%s: %v", path, err)
		}
		if ace.Header.AceType == windows.ACCESS_DENIED_ACE_TYPE {
			continue
		}
		if ace.Header.AceType != windows.ACCESS_ALLOWED_ACE_TYPE {
			t.Errorf("%s: unexpected entry type %d in %s", path, ace.Header.AceType, sd)
			continue
		}
		sid := (*windows.SID)(unsafe.Pointer(&ace.SidStart))
		if !sid.Equals(user.User.Sid) && !sid.IsWellKnown(windows.WinLocalSystemSid) && !sid.IsWellKnown(windows.WinBuiltinAdministratorsSid) {
			t.Errorf("%s: grants access to %s in %s", path, sid, sd)
		}
	}
}
