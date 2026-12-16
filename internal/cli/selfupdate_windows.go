//go:build windows

package cli

import "os"

// swapBinary removes an old target.old, renames target to target.old, which Windows allows while target runs, and
// renames the staged file to target. When the last rename fails it puts target.old back.
func swapBinary(staged, target string) error {
	old := target + ".old"
	// A missing file is the usual case. One that is still open stays, and the rename after it then fails.
	_ = os.Remove(old)
	if err := os.Rename(target, old); err != nil {
		return err
	}
	if err := os.Rename(staged, target); err != nil {
		_ = os.Rename(old, target)
		return err
	}
	return nil
}

// cleanAfterUpdate removes the .old file beside the running binary, ignoring any error.
func cleanAfterUpdate() {
	path, err := selfPath()
	if err != nil {
		return
	}
	_ = os.Remove(path + ".old")
}
