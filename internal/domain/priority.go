package domain

var ranks = map[string]int{"Highest": 1, "High": 2, "Medium": 3, "Low": 4, "Lowest": 5}

// Rank is the priority as a number, Highest 1 to Lowest 5, with Medium for a missing or unknown priority.
func Rank(priority string) int {
	if r, ok := ranks[priority]; ok {
		return r
	}
	return 3
}
