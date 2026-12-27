import { computed, effectScope, reactive, ref, watch } from 'vue';
import { PREFERENCES } from '@/preferences.js';
import { useDueDate } from '@/composables/useDueDate.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';
import { useTicketView } from '@/composables/useTicketView.js';
import { useBoard } from './useBoard.js';
import { useBoardEpics } from './useBoardEpics.js';
import { useBoardSprint } from './useBoardSprint.js';
import { useDoneWindow } from './useDoneWindow.js';
import { useFolderStorage } from './useFolderStorage.js';
import { useLaneSorts } from './useLaneSorts.js';
import { useMeta } from './useMeta.js';

const { matchesText } = useTicketMatch();
const { NONE, PRIORITY_RANK, matchesFilters, compareCodes } = useTicketView();
const { isShowingAll, windowStart, resolvedAt, isRecent } = useDoneWindow();
const { isOverdue } = useDueDate();
// Called as this module loads, so the saved lane sorts are restored before anything reads a lane's sort.
const { laneSort, SORT_FIELDS } = useLaneSorts();

const DEFAULT_FILTERS = { type: [], priority: [], assignee: [], label: [], due: [], epic: [] };
const DEFAULT_SORT = { field: 'manual' };

const NONE_RANK = 99;

const filterTickets = (tickets, text, filters) => {
  const q = (text || '').trim().toLowerCase();
  const f = filters || DEFAULT_FILTERS;
  return tickets.filter((t) => matchesText(t, q) && matchesFilters(t, f, isOverdue));
};

// The sorts that list the newest first, each with the time it reads from a ticket.
const TIMES = { updated: (t) => Date.parse(t.updated || ''), resolved: resolvedAt };

/** Ranks a time by its negative, so ascending order is newest first and an unreadable time is last. */
const newestRank = (ms) => (Number.isNaN(ms) ? Infinity : -ms);

const compare = (field, a, b) => {
  if (field === 'priority') return (PRIORITY_RANK[a.priority] ?? NONE_RANK) - (PRIORITY_RANK[b.priority] ?? NONE_RANK);
  if (field === 'code') return compareCodes(a.code, b.code);
  if (Object.hasOwn(TIMES, field)) {
    const ra = newestRank(TIMES[field](a));
    const rb = newestRank(TIMES[field](b));
    if (ra === rb) return 0;
    return ra < rb ? -1 : 1;
  }
  return 0;
};

// The tickets arrive in the one order, so the manual sort keeps them as they are and any other sort breaks its ties by
// that order.
const sortTickets = (tickets, sort) => {
  const { field } = sort || DEFAULT_SORT;
  if (field === 'manual') return [...tickets];
  const indexed = tickets.map((t, i) => [t, i]);
  indexed.sort((a, b) => {
    const c = compare(field, a[0], b[0]);
    return c !== 0 ? c : a[1] - b[1];
  });
  return indexed.map((p) => p[0]);
};

// recent is null while the board is filtering, so every match shows whatever its age.
const groupByColumn = (tickets, columns, recent, isShowingAll) => {
  return columns
    .filter((c) => !c.hidden)
    .map((c) => {
      const all = tickets.filter((t) => t.column === c.name);
      const kept = recent && c.resolved ? all.filter(recent) : all;
      return { name: c.name, tickets: isShowingAll ? all : kept, total: all.length, hidden: all.length - kept.length };
    });
};

const STORAGE_KEY = PREFERENCES.boardView;

// Priority names a saved view may still hold, mapped to the names the board uses now.
const RENAMED_PRIORITIES = { Highest: 'Critical', Lowest: 'Trivial' };

const text = ref('');
const filters = reactive(structuredClone(DEFAULT_FILTERS));
const sort = reactive({ ...DEFAULT_SORT });
const filtering = computed(
  () => text.value.trim() !== '' || Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length),
);

// Restores the saved filters and sort. Storage that throws or holds something unreadable leaves the defaults.
const restore = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return;
    for (const key of Object.keys(DEFAULT_FILTERS)) {
      const list = saved.filters?.[key];
      if (!Array.isArray(list) || !list.every((v) => typeof v === 'string')) continue;
      filters[key] = key === 'priority' ? list.map((v) => RENAMED_PRIORITIES[v] ?? v) : list;
    }
    if (SORT_FIELDS.includes(saved.sort?.field)) sort.field = saved.sort.field;
  } catch {
    // unreadable storage leaves the defaults
  }
};

const save = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ filters, sort }));
  } catch {
    // storage may be full or blocked; the view just is not remembered
  }
};

restore();

const { columns, ordered } = useBoard();

const { isOnBoard } = useBoardEpics();
const { sprint, isInScope } = useBoardSprint();

/** Gives the sort in effect in a lane. */
const sortOf = (name) => laneSort(name) ?? sort.field;

const viewColumns = computed(() => {
  const start = windowStart(Date.now());
  const recent = filtering.value || sprint.value ? null : (t) => isRecent(t, start);
  const onBoard = ordered.value.filter((t) => isOnBoard(t) && isInScope(t));
  const lanes = groupByColumn(filterTickets(onBoard, text.value, filters), columns.value, recent, isShowingAll.value);
  return lanes.map((lane) => ({ ...lane, tickets: sortTickets(lane.tickets, { field: sortOf(lane.name) }) }));
});

// The collapsed lanes, by column name. They are kept in this browser, per project folder.
const collapsed = reactive(new Set());

// The lanes the board shows and does not collapse.
const openColumns = computed(() => viewColumns.value.filter((c) => !collapsed.has(c.name)));

const { meta } = useMeta();
const laneStorage = useFolderStorage(PREFERENCES.lanes);
let isRestored = false;

/** Saves the names of the collapsed lanes the project still has. */
const saveLanes = () => {
  const names = columns.value.filter((c) => collapsed.has(c.name)).map((c) => c.name);
  if (isRestored) laneStorage.saveFolder(meta.value?.dir, names);
};

/** Collapses the lanes saved for this folder, and forgets the names of lanes that no longer exist. */
const restoreLanes = (dir, cols) => {
  const names = laneStorage.readFolder(dir);
  if (!Array.isArray(names)) return;
  for (const c of cols) if (names.includes(c.name)) collapsed.add(c.name);
  saveLanes();
};

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  watch([filters, sort], save, { deep: true });

  // Restores this folder's collapsed lanes once the folder and its columns are known. A malformed entry leaves every
  // lane expanded.
  watch(
    [() => meta.value?.dir, columns],
    ([dir, cols]) => {
      if (isRestored || !dir || !cols.length) return;
      isRestored = true;
      restoreLanes(dir, cols);
    },
    { immediate: true },
  );

  watch(collapsed, saveLanes, { deep: true });
};

const toggleColumn = (name) => {
  if (collapsed.has(name)) collapsed.delete(name);
  else collapsed.add(name);
};

const shownNames = () => columns.value.filter((c) => !c.hidden).map((c) => c.name);

// True when name is the one lane left open, every other one collapsed.
const isolated = (name) => {
  const names = shownNames();
  return names.length > 1 && !collapsed.has(name) && names.every((n) => n === name || collapsed.has(n));
};

// Collapses every lane but name, or, when name is already the only one open, opens them all again.
const isolateColumn = (name) => {
  const open = isolated(name);
  collapsed.clear();
  if (!open) for (const n of shownNames()) if (n !== name) collapsed.add(n);
};

/**
 * Provides the filter, sort and grouping for the board. It never mutates its inputs.
 *
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   filters: { type: string[], priority: string[], assignee: string[], label: string[], due: string[], epic: string[] },
 *   sort: { field: string },
 *   filtering: import('vue').ComputedRef<boolean>,
 *   viewColumns: import('vue').ComputedRef<{ name: string, tickets: import('@/api/tickets.js').Ticket[], total: number, hidden: number }[]>,
 *   collapsed: Set<string>,
 *   openColumns: import('vue').ComputedRef<{ name: string, tickets: import('@/api/tickets.js').Ticket[], total: number, hidden: number }[]>,
 *   toggleColumn: (name: string) => void,
 *   isolated: (name: string) => boolean,
 *   isolateColumn: (name: string) => void,
 *   sortOf: (name: string) => string,
 *   DEFAULT_FILTERS: { type: string[], priority: string[], assignee: string[], label: string[], due: string[], epic: string[] },
 *   NONE: string,
 *   PRIORITY_RANK: Record<string, number>,
 * }} The filter text, the values chosen in each filter menu, the sort (its field is one useLaneSorts lists), whether the
 *   board is filtering, the shown lanes (epics left out while the board hides them, and tickets outside the active sprint while one scopes the board) each with the tickets it lists, its
 *   total and how many a Done window hides, the names of the collapsed lanes (kept in this browser, per project
 *   folder), the shown lanes that are not collapsed, the function that collapses or opens a lane, whether a lane is the one left open, the function that
 *   collapses every lane but one (or opens them all again when it is already the only one open), the filters with
 *   nothing chosen, the filter value that selects tickets with no assignee, and the rank of each priority
 *   name. Each lane is sorted on its own: sortOf gives the sort in effect in a lane, which is its
 *   own sort from useLaneSorts or, while it has none, the board's.
 */
export const useBoardView = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return {
    text,
    filters,
    sort,
    filtering,
    viewColumns,
    collapsed,
    openColumns,
    toggleColumn,
    isolated,
    isolateColumn,
    sortOf,
    DEFAULT_FILTERS,
    NONE,
    PRIORITY_RANK,
  };
};
