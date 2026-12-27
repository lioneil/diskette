// A filter value that selects tickets with no assignee, no sprint or no epic.
const NONE = '\u0000none';
// The due filter value that selects late tickets, spelled as the list query and the address spell it.
const OVERDUE = 'overdue';

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 };

// With NONE chosen, a missing value matches as well as any other chosen value.
const matchesOrNone = (chosen, value) => {
  return chosen.includes(value) || (!value && chosen.includes(NONE));
};

// With NONE chosen, a ticket that is not an epic and has no parent matches as well as one under a chosen epic. An epic
// has no parent either, but it is an epic itself, so No epic never lists it.
const matchesEpic = (chosen, t) => {
  return chosen.includes(t.parent) || (chosen.includes(NONE) && t.type !== 'epic' && !t.parent);
};

// A late ticket matches Overdue as well as its own date, and a ticket with no date matches NONE.
const matchesDue = (chosen, t, isOverdue) => matchesOrNone(chosen, t.due) || (chosen.includes(OVERDUE) && isOverdue(t));

const matchesFilters = (t, f, isOverdue) => {
  if (f.type?.length && !f.type.includes(t.type)) return false;
  if (f.priority?.length && !f.priority.includes(t.priority)) return false;
  if (f.assignee?.length && !matchesOrNone(f.assignee, t.assignee)) return false;
  if (f.sprint?.length && !matchesOrNone(f.sprint, t.sprint)) return false;
  if (f.label?.length && !(t.labels || []).some((l) => f.label.includes(l))) return false;
  if (f.due?.length && !matchesDue(f.due, t, isOverdue)) return false;
  if (f.column?.length && !f.column.includes(t.column)) return false;
  if (f.epic?.length && !matchesEpic(f.epic, t)) return false;
  return true;
};

const compareCodes = (a, b) => {
  const ma = /^(.*?)-?(\d+)$/.exec(a || '');
  const mb = /^(.*?)-?(\d+)$/.exec(b || '');
  if (!ma || !mb) return (a || '').localeCompare(b || '');
  if (ma[1] !== mb[1]) return ma[1] < mb[1] ? -1 : 1;
  return Number(ma[2]) - Number(mb[2]);
};

// The values a menu offers: those on the tickets now, plus any chosen earlier that no ticket has any more.
const menuValues = (tickets, chosen, pick) => {
  const set = new Set();
  for (const t of tickets) for (const v of pick(t)) if (v) set.add(v);
  for (const v of chosen) if (v !== NONE) set.add(v);
  return [...set];
};

/**
 * Provides the filter test, the comparisons and the menu values that the board and the Planning page share.
 *
 * @returns {{
 *   NONE: string,
 *   OVERDUE: string,
 *   PRIORITY_RANK: Record<string, number>,
 *   matchesFilters: (ticket: object, filters: Partial<Record<'type' | 'priority' | 'assignee' | 'label' | 'due' | 'sprint' | 'column' | 'epic', string[]>>, isOverdue: (ticket: object) => boolean) => boolean,
 *   compareCodes: (a: string, b: string) => number,
 *   menuValues: (tickets: object[], chosen: string[], pick: (ticket: object) => (string | undefined)[]) => string[],
 * }} The filter value for no assignee, due date, sprint or epic, the due value for late tickets, the rank of each
 *   priority, the test that returns whether a ticket passes every filter that has a value chosen (NONE in epic selects a
 *   ticket that is not an epic and has no parent, and isOverdue says whether a ticket is late), the comparison that orders codes by prefix and then by number, and the function that returns the values a
 *   menu offers: those on the tickets plus any chosen value other than NONE.
 */
export const useTicketView = () => {
  return { NONE, OVERDUE, PRIORITY_RANK, matchesFilters, compareCodes, menuValues };
};
