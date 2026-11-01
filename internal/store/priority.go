package store

// RenamedPriorities maps each priority name an older file may still hold to the name that replaced it.
var RenamedPriorities = map[string]string{"Highest": "Critical", "Lowest": "Trivial"}

// CanonicalPriority returns the current name of a priority: the new name for a renamed one, and value itself for any
// other.
func CanonicalPriority(value string) string {
	if now, ok := RenamedPriorities[value]; ok {
		return now
	}
	return value
}
