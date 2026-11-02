import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useSprints } from '@/composables/useSprints.js';

// Codes compare as numbers, so SPRINT-0009 comes before SPRINT-0010.
const byCode = (a, b) => a.code.localeCompare(b.code, undefined, { numeric: true });
const sum = (rows) => rows.reduce((total, t) => total + (t.points ?? 0), 0);
const BACKLOG = Object.freeze({ code: 'backlog', name: 'Backlog', state: 'backlog' });

/**
 * The groups of the Planning page, derived from the shared sprint list and the board's tickets, so a live reload of
 * either changes the page. A sprint's rows are the tickets whose sprint is its code; the backlog's rows are the open
 * tickets in no sprint, a ticket being open when its column is not one the project marks resolved. A group's rows
 * follow their stored planning order, then the board's column order and the order of its lane.
 * @returns {{
 *   active: import('vue').ComputedRef<object | null>,
 *   planned: import('vue').ComputedRef<object[]>,
 *   closed: import('vue').ComputedRef<object[]>,
 *   quiet: import('vue').ComputedRef<boolean>,
 *   hasSprints: import('vue').ComputedRef<boolean>,
 *   backlog: { code: string, name: string, state: string },
 *   rowsFor: (group: { code: string }) => object[],
 *   tally: (rows: object[]) => string,
 *   completion: (code: string) => { open: object[], points: number, target: object | null },
 *   lane: (column: string) => string[],
 *   groupOf: (code: string) => object,
 *   groupsInOrder: () => object[],
 *   tallyAfter: (group: { code: string }, code: string) => string,
 * }} The active sprint, the planned sprints by code, the closed sprints newest first, whether no sprint is active or
 *   planned, whether any sprint exists, the backlog group, a group's rows, a tally such as "3 tickets, 10 points",
 *   what completing a sprint moves and where, the codes of a column's tickets on the whole board, the group a ticket
 *   is in, the groups a ticket can move between in page order, and the tally a group would show with a ticket added
 *   to it or taken out of it.
 */
export function usePlanningGroups() {
  const { tickets, columns } = useBoard();
  const { sprints } = useSprints();
  const { count } = useFormat();

  const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
  const isOpen = (ticket) => !resolved.value.has(ticket.column);

  // Ranked tickets come first, by rank and then code. The board's array is already in lane order, so a stable sort by
  // the column's place keeps each lane's order for the tickets with no rank.
  const columnIndex = computed(() => new Map(columns.value.map((c, i) => [c.name, i])));
  const inColumnOrder = computed(() => {
    const at = (t) => columnIndex.value.get(t.column) ?? columns.value.length;
    const ranked = (t) => t.rank != null;
    return [...tickets.value].sort((a, b) => {
      if (ranked(a) && ranked(b)) return a.rank - b.rank || byCode(a, b);
      if (ranked(a) !== ranked(b)) return ranked(a) ? -1 : 1;
      return at(a) - at(b);
    });
  });

  const bySprint = computed(() => {
    const map = new Map();
    for (const ticket of inColumnOrder.value) {
      if (!ticket.sprint) continue;
      if (!map.has(ticket.sprint)) map.set(ticket.sprint, []);
      map.get(ticket.sprint).push(ticket);
    }
    return map;
  });
  const backlogRows = computed(() => inColumnOrder.value.filter((t) => !t.sprint && isOpen(t)));

  const active = computed(() => sprints.value.find((s) => s.state === 'active') ?? null);
  // A sprint whose state is neither active nor closed is planned, as the server reads it.
  const planned = computed(() =>
    sprints.value.filter((s) => s.state !== 'active' && s.state !== 'closed').sort(byCode),
  );
  const closed = computed(() => sprints.value.filter((s) => s.state === 'closed').sort((a, b) => byCode(b, a)));
  const quiet = computed(() => !active.value && planned.value.length === 0);
  const hasSprints = computed(() => sprints.value.length > 0);

  const rowsFor = (group) => (group.code === BACKLOG.code ? backlogRows.value : (bySprint.value.get(group.code) ?? []));
  const tally = (rows) => `${count(rows.length, 'ticket')}, ${count(sum(rows), 'point')}`;

  // Completing a sprint moves its open tickets to the lowest-numbered planned sprint, or out of any sprint.
  function completion(code) {
    const open = (bySprint.value.get(code) ?? []).filter(isOpen);
    return { open, points: sum(open), target: planned.value[0] ?? null };
  }

  const lane = (column) => tickets.value.filter((t) => t.column === column).map((t) => t.code);

  function groupOf(code) {
    const sprint = tickets.value.find((t) => t.code === code)?.sprint;
    return sprints.value.find((s) => s.code === sprint) ?? BACKLOG;
  }

  const groupsInOrder = () =>
    hasSprints.value ? [...(active.value ? [active.value] : []), ...planned.value, BACKLOG] : [];

  // The group's rows with the ticket taken out when it is one of them, or put in when it is not. The Backlog lists open
  // tickets only, so a done ticket is not put in it.
  function tallyAfter(group, code) {
    const rows = rowsFor(group);
    if (rows.some((t) => t.code === code)) return tally(rows.filter((t) => t.code !== code));
    const ticket = tickets.value.find((t) => t.code === code);
    const listed = ticket && (group.code !== BACKLOG.code || isOpen(ticket));
    return tally(listed ? [...rows, ticket] : rows);
  }

  return {
    active,
    planned,
    closed,
    quiet,
    hasSprints,
    backlog: BACKLOG,
    rowsFor,
    tally,
    completion,
    lane,
    groupOf,
    groupsInOrder,
    tallyAfter,
  };
}
