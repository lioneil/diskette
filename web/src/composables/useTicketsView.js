import { computed, effectScope, reactive, ref, watch } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { PREFERENCES } from '@/preferences.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFilterMenus } from '@/composables/useFilterMenus.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';
import { useTicketView } from '@/composables/useTicketView.js';

const { PRIORITY_RANK, compareCodes, matchesFilters } = useTicketView();
const { matchesText } = useTicketMatch();

const STORAGE_KEY = PREFERENCES.ticketsView;

const SORT_FIELDS = [
  { key: 'code', label: 'Code' },
  { key: 'title', label: 'Title' },
  { key: 'type', label: 'Type' },
  { key: 'column', label: 'Column' },
  { key: 'priority', label: 'Priority' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'sprint', label: 'Sprint' },
  { key: 'points', label: 'Points' },
  { key: 'updated', label: 'Updated' },
];
/** @type {('type' | 'priority' | 'assignee' | 'label' | 'sprint' | 'column')[]} */
const MENU_KEYS = ['type', 'priority', 'assignee', 'label', 'sprint', 'column'];
/** @type {{ key: string, order: 'asc' | 'desc' }[]} */
const DEFAULT_SORT = [{ key: 'updated', order: 'desc' }];

const text = ref('');
const filters = reactive({ type: [], priority: [], assignee: [], label: [], sprint: [], column: [] });
const sortBy = ref(structuredClone(DEFAULT_SORT));
const archived = ref(false);
const archive = ref([]);
const archiveLoaded = ref(false);
const archiveError = ref(null);

// Restores the saved view, keeping each part that is readable and the default for the rest. Storage that throws or
// holds something unreadable leaves the defaults.
const restore = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return;
    for (const key of MENU_KEYS) {
      const list = saved.filters?.[key];
      if (Array.isArray(list) && list.every((v) => typeof v === 'string')) filters[key] = list;
    }
    const by = saved.sortBy;
    if (
      Array.isArray(by) &&
      by.length === 1 &&
      SORT_FIELDS.some((f) => f.key === by[0]?.key) &&
      (by[0].order === 'asc' || by[0].order === 'desc')
    ) {
      sortBy.value = [{ key: by[0].key, order: by[0].order }];
    }
    if (typeof saved.archived === 'boolean') archived.value = saved.archived;
  } catch {
    // unreadable storage leaves the defaults
  }
};

const save = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ filters, sortBy: sortBy.value, archived: archived.value }));
  } catch {
    // storage may be full or blocked; the view just is not remembered
  }
};

restore();

const { tickets, columns } = useBoard();
const { buildMenus } = useFilterMenus();
const { pulse } = useLiveUpdates();

// The source is the archived list only once it has loaded without an error; until then, and after a failed fetch, the
// board's tickets are listed.
const source = computed(() =>
  archived.value && archiveLoaded.value && !archiveError.value ? archive.value : tickets.value,
);

// Only the latest fetch may write: a slower earlier answer is dropped.
let latest = 0;
const fetchArchive = async () => {
  const mine = ++latest;
  try {
    const list = await listTickets('', true);
    if (mine !== latest) return;
    archive.value = list;
    archiveLoaded.value = true;
    archiveError.value = null;
  } catch (e) {
    if (mine !== latest) return;
    archiveError.value = e;
  }
};

const columnNames = computed(() => columns.value.map((c) => c.name));
const order = (name) => {
  const at = columnNames.value.indexOf(name);
  return at === -1 ? columnNames.value.length : at;
};

const customKeySort = {
  code: compareCodes,
  sprint: compareCodes,
  priority: (a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99),
  column: (a, b) => order(a) - order(b),
  updated: (a, b) => (Date.parse(a) || 0) - (Date.parse(b) || 0),
};

const menus = computed(() => {
  const names = archived.value ? columnNames.value : columns.value.filter((c) => !c.hidden).map((c) => c.name);
  return buildMenus(source.value, filters, MENU_KEYS, { columns: names });
});

const anyMenuFilter = computed(() => MENU_KEYS.some((k) => filters[k].length));
const isFiltering = computed(() => text.value.trim() !== '' || anyMenuFilter.value);

const clear = () => {
  for (const k of MENU_KEYS) filters[k] = [];
};
const clearAll = () => {
  text.value = '';
  clear();
};

const rows = computed(() => {
  const query = text.value.trim().toLowerCase();
  return source.value.filter((t) => matchesText(t, query) && matchesFilters(t, filters));
});
const listed = computed(() => source.value.length);

// "128 tickets", "1 ticket", "12 of 128 tickets", "1 of 1 ticket": the noun follows the last number.
const noun = (n) => (n === 1 ? 'ticket' : 'tickets');
const count = computed(() =>
  isFiltering.value
    ? `${rows.value.length} of ${listed.value} ${noun(listed.value)}`
    : `${listed.value} ${noun(listed.value)}`,
);

const sortItems = computed(() => [
  ...SORT_FIELDS.map((f) => ({
    key: f.key,
    label: f.label,
    role: 'menuitemradio',
    checked: sortBy.value[0].key === f.key,
  })),
  { separator: true },
  { key: 'asc', label: 'Ascending', role: 'menuitemradio', checked: sortBy.value[0].order === 'asc', skipStep: true },
  {
    key: 'desc',
    label: 'Descending',
    role: 'menuitemradio',
    checked: sortBy.value[0].order === 'desc',
    skipStep: true,
  },
]);

const pickSort = (key) => {
  if (SORT_FIELDS.some((f) => f.key === key)) sortBy.value = [{ key, order: 'asc' }];
  else if (key === 'asc' || key === 'desc') sortBy.value = [{ key: sortBy.value[0].key, order: key }];
};

const sortSaid = computed(() => {
  const { key, order: direction } = sortBy.value[0];
  const label = SORT_FIELDS.find((f) => f.key === key).label;
  return `Sorted by ${label}, ${direction === 'asc' ? 'ascending' : 'descending'}`;
});

const extraItems = computed(() => [
  { key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: archived.value },
]);
const pickExtra = (key) => {
  if (key === 'archived') archived.value = !archived.value;
};

// Whether the project has any ticket to list: the board's, or the archived list once it has loaded.
const hasAny = computed(() => tickets.value.length > 0 || (archiveLoaded.value && archive.value.length > 0));

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  watch(() => ({ filters, sortBy: sortBy.value, archived: archived.value }), save, { deep: true });
  watch(
    archived,
    (on) => {
      if (on) fetchArchive();
    },
    { immediate: true },
  );
  watch(pulse, () => {
    if (archived.value) fetchArchive();
  });
};

/**
 * Provides the Tickets page's search text, filters, sort and Show archived switch, kept in this browser (the text is
 * not), with the rows they leave, the counts, the menus that change them and the rules that order the table.
 *
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   filters: { type: string[], priority: string[], assignee: string[], label: string[], sprint: string[], column: string[] },
 *   sortBy: import('vue').Ref<{ key: string, order: 'asc' | 'desc' }[]>,
 *   archived: import('vue').Ref<boolean>,
 *   menus: import('vue').ComputedRef<{ key: string, label: string, options: object[], noDataText?: string }[]>,
 *   anyMenuFilter: import('vue').ComputedRef<boolean>,
 *   isFiltering: import('vue').ComputedRef<boolean>,
 *   clear: () => void,
 *   clearAll: () => void,
 *   rows: import('vue').ComputedRef<object[]>,
 *   listed: import('vue').ComputedRef<number>,
 *   count: import('vue').ComputedRef<string>,
 *   hasAny: import('vue').ComputedRef<boolean>,
 *   archiveError: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   retryArchive: () => Promise<void>,
 *   customKeySort: Record<string, (a: string, b: string) => number>,
 *   sortItems: import('vue').ComputedRef<object[]>,
 *   pickSort: (key: string) => void,
 *   sortSaid: import('vue').ComputedRef<string>,
 *   extraItems: import('vue').ComputedRef<object[]>,
 *   pickExtra: (key: string) => void,
 * }} The search text, the values chosen in each menu, the sort, the switch, the six menus, whether any menu or the
 *   text narrows the list, the calls that empty them, the tickets that pass, how many are listed, the sentence that
 *   counts them, whether any ticket exists, the archived fetch's error and its retry, the comparisons for the table's
 *   sortable columns, the sort menu's rows and its pick, the sentence that says the sort, and the extra row of the
 *   phone menu with its pick.
 */
export const useTicketsView = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  return {
    text,
    filters,
    sortBy,
    archived,
    menus,
    anyMenuFilter,
    isFiltering,
    clear,
    clearAll,
    rows,
    listed,
    count,
    hasAny,
    archiveError,
    retryArchive: fetchArchive,
    customKeySort,
    sortItems,
    pickSort,
    sortSaid,
    extraItems,
    pickExtra,
  };
};
