//go:build !windows

package cli

import "os"

// swapBinary renames the staged file over target.
func swapBinary(staged, target string) error {
	return os.Rename(staged, target)
}

// cleanAfterUpdate does nothing: only Windows keeps the old binary.
func cleanAfterUpdate() {}
