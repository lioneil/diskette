package domain

import "github.com/lioneil/diskette/internal/store"

var ranks = map[string]int{"Critical": 1, "High": 2, "Medium": 3, "Low": 4, "Trivial": 5}

// Rank is the priority as a number, Critical 1 to Trivial 5, with Medium for a missing or unknown priority. The old
// names Highest and Lowest rank as Critical and Trivial.
func Rank(priority string) int {
	if r, ok := ranks[store.CanonicalPriority(priority)]; ok {
		return r
	}
	return 3
}
