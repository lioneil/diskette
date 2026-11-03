# Story points

Tickets are estimated in points from the Fibonacci sequence: 1, 2, 3, 5, 8 or 13. The gaps widen as the numbers grow because a larger ticket is harder to estimate precisely, so 4, 6 or 7 points is never an estimate.

- **1 to 5:** estimate and build as it is.
- **8:** look for natural breaking points, such as a backend change and its UI, or a feature and its settings entry. Split the ticket into smaller tickets where one exists, or accept the 8 when the work does not divide cleanly.
- **13:** the ticket must be broken down into smaller tickets before anyone starts it. A 13 is too large for one ticket.

Points are set with `diskette new --points N` or `diskette edit`, and the sprint totals in `diskette sprint show` add them up.
