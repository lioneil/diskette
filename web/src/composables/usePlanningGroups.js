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
 * follow the one order of the board's tickets: by rank and then code, with the ones with no rank last. Epics never join
 * a sprint, so every group leaves them out.
 *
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
 *   groupOf: (code: string) => object,
 *   groupsInOrder: () => object[],
 *   tallyAfter: (group: { code: string }, codes: string[], to: string) => string,
 * }} The active sprint, the planned sprints by code, the closed sprints newest first, whether no sprint is active or
 *   planned, whether any sprint exists, the backlog group, a group's rows, a tally such as "3 tickets, 10 points",
 *   what completing a sprint moves and where, the codes of a column's tickets on the whole board, the group a ticket
 *   is in, the groups a ticket can move between in page order, and the tally a group would show once the tickets with
 *   the given codes have moved to the group with the code `to`.
 */
export const usePlanningGroups = () => {
  const { tickets, ordered, columns } = useBoard();
  const { sprints } = useSprints();
  const { count } = useFormat();

  const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
  const isOpen = (ticket) => !resolved.value.has(ticket.column);

  const withoutEpics = computed(() => ordered.value.filter((t) => t.type !== 'epic'));

  const bySprint = computed(() => {
    const map = new Map();
    for (const ticket of withoutEpics.value) {
      if (!ticket.sprint) continue;
      if (!map.has(ticket.sprint)) map.set(ticket.sprint, []);
      map.get(ticket.sprint).push(ticket);
    }
    return map;
  });
  const backlogRows = computed(() => withoutEpics.value.filter((t) => !t.sprint && isOpen(t)));

  const active = computed(() => sprints.value.find((s) => s.state === 'active') ?? null);
  // A sprint whose state is neither active nor closed is planned, as the server reads it.
  const planned = computed(() =>
    sprints.value.filter((s) => s.state !== 'active' && s.state !== 'closed').sort(byCode),
  );
  const closed = computed(() => sprints.value.filter((s) => s.state === 'closed').sort((a, b) => byCode(b, a)));
  const quiet = computed(() => !active.value && planned.value.length === 0);
  const hasSprints = computed(() => sprints.value.length > 0);

  // A sprint's rows come from the loaded tickets, which never include the archived column, so they match the server's
  // group, which leaves the hidden columns out.
  const rowsFor = (group) => (group.code === BACKLOG.code ? backlogRows.value : (bySprint.value.get(group.code) ?? []));
  const tally = (rows) => `${count(rows.length, 'ticket')}, ${count(sum(rows), 'point')}`;

  // Completing a sprint moves its open tickets to the lowest-numbered planned sprint, or out of any sprint.
  const completion = (code) => {
    const open = (bySprint.value.get(code) ?? []).filter(isOpen);
    return { open, points: sum(open), target: planned.value[0] ?? null };
  };

  const groupOf = (code) => {
    const sprint = tickets.value.find((t) => t.code === code)?.sprint;
    return sprints.value.find((s) => s.code === sprint) ?? BACKLOG;
  };

  const groupsInOrder = () =>
    hasSprints.value ? [...(active.value ? [active.value] : []), ...planned.value, BACKLOG] : [];

  // The tally of a group once codes have gone to the group whose code is to: the target lists its rows and every one of
  // the codes it lacks (the Backlog only the open ones), and any other group its rows without the codes.
  const tallyAfter = (group, codes, to) => {
    const rows = rowsFor(group);
    const moving = new Set(codes);
    if (group.code !== to) return tally(rows.filter((t) => !moving.has(t.code)));
    const listed = new Set(rows.map((t) => t.code));
    const joining = tickets.value.filter(
      (t) => moving.has(t.code) && !listed.has(t.code) && (group.code !== BACKLOG.code || isOpen(t)),
    );
    return tally([...rows, ...joining]);
  };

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
    groupOf,
    groupsInOrder,
    tallyAfter,
  };
};
