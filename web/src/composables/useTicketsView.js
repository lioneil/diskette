import { computed, effectScope, reactive, ref, watch } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { PREFERENCES } from '@/preferences.js';
import { useBoard } from '@/composables/useBoard.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useDueDate } from '@/composables/useDueDate.js';
import { useFilterMenus } from '@/composables/useFilterMenus.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useTicketMatch } from '@/composables/useTicketMatch.js';
import { useTicketView } from '@/composables/useTicketView.js';

const { PRIORITY_RANK, compareCodes, matchesFilters } = useTicketView();
const { matchesText } = useTicketMatch();
const { isOverdue } = useDueDate();

const STORAGE_KEY = PREFERENCES.ticketsView;

const SORT_FIELDS = [
  { key: 'code', label: 'Code' },
  { key: 'title', label: 'Title' },
  { key: 'type', label: 'Type' },
  { key: 'column', label: 'Column' },
  { key: 'priority', label: 'Priority' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'sprint', label: 'Sprint' },
  { key: 'due', label: 'Due' },
  { key: 'points', label: 'Points' },
  { key: 'updated', label: 'Updated' },
];
/** @type {('type' | 'priority' | 'assignee' | 'label' | 'due' | 'sprint' | 'column')[]} */
const MENU_KEYS = ['type', 'priority', 'assignee', 'label', 'due', 'sprint', 'column'];
// Every filter the page keeps: the menus' and the Epic menu's, which the toolbar draws apart from its menus.
const FILTER_KEYS = [...MENU_KEYS, 'epic'];
/** @type {{ key: string, order: 'asc' | 'desc' }[]} */
const DEFAULT_SORT = [{ key: 'updated', order: 'desc' }];

// The page sizes the table offers, and the only ones a saved view may restore.
const ITEMS_PER_PAGE_OPTIONS = [25, 50, 100];

const text = ref('');
const filters = reactive({
  type: [],
  priority: [],
  assignee: [],
  label: [],
  due: [],
  sprint: [],
  column: [],
  epic: [],
});
const sortBy = ref(structuredClone(DEFAULT_SORT));
const itemsPerPage = ref(50);
const archived = ref(false);
const archive = ref(/** @type {object[]} */ ([]));
const isArchiveLoaded = ref(false);
const archiveError = ref(/** @type {import('@/api/client.js').ApiError | null} */ (null));
const isFetchingArchive = ref(false);
// Whether Show archived is on and its first list has not yet answered, so a live refetch never counts.
const isArchivePending = computed(() => archived.value && !isArchiveLoaded.value && !archiveError.value);
// Whether the Tickets page is on screen, which the page sets while it is mounted.
const isOpen = ref(false);

// Restores the saved view, keeping each part that is readable and the default for the rest. Storage that throws or
// holds something unreadable leaves the defaults.
const restore = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return;
    for (const key of FILTER_KEYS) {
      const list = saved.filters?.[key];
      if (Array.isArray(list) && list.every((v) => typeof v === 'string')) filters[key] = list;
    }
    const by = saved.sortBy;
    if (Array.isArray(by) && by.length === 0) sortBy.value = [];
    else if (
      Array.isArray(by) &&
      by.length === 1 &&
      SORT_FIELDS.some((f) => f.key === by[0]?.key) &&
      (by[0].order === 'asc' || by[0].order === 'desc')
    ) {
      sortBy.value = [{ key: by[0].key, order: by[0].order }];
    }
    if (ITEMS_PER_PAGE_OPTIONS.includes(saved.itemsPerPage)) itemsPerPage.value = saved.itemsPerPage;
    if (typeof saved.archived === 'boolean') archived.value = saved.archived;
  } catch {
    // unreadable storage leaves the defaults
  }
};

// Keeps the view in this browser's storage.
const save = () => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ filters, sortBy: sortBy.value, archived: archived.value, itemsPerPage: itemsPerPage.value }),
    );
  } catch {
    // storage may be full or blocked; the view just is not remembered
  }
};

restore();

const { tickets, columns } = useBoard();
const { buildMenus } = useFilterMenus();
const { pulse, reloaded } = useLiveUpdates();

// The source is the archived list only once it has loaded without an error; until then, and after a failed fetch, the
// board's tickets are listed.
const source = computed(() =>
  archived.value && isArchiveLoaded.value && !archiveError.value ? archive.value : tickets.value,
);

// Only the latest fetch may write: a slower earlier answer is dropped.
let latest = 0;
const fetchArchive = async () => {
  const mine = ++latest;
  isFetchingArchive.value = true;
  try {
    const list = await listTickets('', true);
    if (mine !== latest) return;
    archive.value = list;
    isArchiveLoaded.value = true;
    archiveError.value = null;
  } catch (e) {
    if (mine !== latest) return;
    archiveError.value = e;
  } finally {
    if (mine === latest) isFetchingArchive.value = false;
  }
};

const columnNames = computed(() => columns.value.map((c) => c.name));
// The position of a column in the board, with a column the board does not have last.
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

const { isUsingSprints } = useSprintsSetting();
const menuKeys = computed(() => (isUsingSprints.value ? MENU_KEYS : MENU_KEYS.filter((k) => k !== 'sprint')));
const sortFields = computed(() => (isUsingSprints.value ? SORT_FIELDS : SORT_FIELDS.filter((f) => f.key !== 'sprint')));

const menus = computed(() => {
  const names = archived.value ? columnNames.value : columns.value.filter((c) => !c.hidden).map((c) => c.name);
  return buildMenus(source.value, filters, menuKeys.value, { columns: names });
});

const anyMenuFilter = computed(() => FILTER_KEYS.some((k) => filters[k].length));
const isFiltering = computed(() => text.value.trim() !== '' || anyMenuFilter.value);

// Empties every filter menu.
const clear = () => {
  for (const k of FILTER_KEYS) filters[k] = [];
};
// Empties every filter menu and the search text.
const clearAll = () => {
  text.value = '';
  clear();
};

const rows = computed(() => {
  const query = text.value.trim().toLowerCase();
  return source.value.filter((t) => matchesText(t, query) && matchesFilters(t, filters, isOverdue));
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
  ...sortFields.value.map((f) => ({
    key: f.key,
    label: f.label,
    role: 'menuitemradio',
    checked: sortBy.value[0]?.key === f.key,
  })),
  { separator: true },
  { key: 'asc', label: 'Ascending', role: 'menuitemradio', checked: sortBy.value[0]?.order === 'asc', skipStep: true },
  {
    key: 'desc',
    label: 'Descending',
    role: 'menuitemradio',
    checked: sortBy.value[0]?.order === 'desc',
    skipStep: true,
  },
]);

// Sorts by the field a row of the sort menu names, or sets the direction the sort goes in. With no field sorted, a
// direction sorts by Updated.
const pickSort = (key) => {
  if (SORT_FIELDS.some((f) => f.key === key)) sortBy.value = [{ key, order: 'asc' }];
  else if (key === 'asc' || key === 'desc') {
    const field = sortBy.value[0]?.key ?? DEFAULT_SORT[0].key;
    sortBy.value = [{ key: field, order: key }];
  }
};

const sortSaid = computed(() => {
  if (!sortBy.value.length) return 'Sort cleared';
  const { key, order: direction } = sortBy.value[0];
  const label = SORT_FIELDS.find((f) => f.key === key).label;
  return `Sorted by ${label}, ${direction === 'asc' ? 'ascending' : 'descending'}`;
});

const extraItems = computed(() => [
  { key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: archived.value },
]);
// Turns on or off the extra row of the phone menu a key names.
const pickExtra = (key) => {
  if (key === 'archived') archived.value = !archived.value;
};

// Whether any ticket is listed: the board's, or the archived list once it has loaded while Show archived is on.
const hasAny = computed(() => source.value.length > 0);

// The watchers are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watchers on the shared state, once, inside the detached scope. */
const wire = () => {
  watch(() => ({ filters, sortBy: sortBy.value, archived: archived.value, itemsPerPage: itemsPerPage.value }), save, {
    deep: true,
  });
  // The Sprint filter and a sort by sprint have no menu while sprints are off, so each is reset. A save the server
  // refuses leaves them reset: the switch changes the board at once, and a refusal on a local board is rare.
  watch(
    () => !isUsingSprints.value && filters.sprint.length > 0,
    (isStale) => {
      if (isStale) filters.sprint = [];
    },
    { immediate: true },
  );
  watch(
    () => !isUsingSprints.value && sortBy.value[0]?.key === 'sprint',
    (isStale) => {
      if (isStale) sortBy.value = structuredClone(DEFAULT_SORT);
    },
    { immediate: true },
  );
  // Turning the switch on drops the last list and error, so nothing stale shows until the fetch answers.
  watch(
    archived,
    (on) => {
      if (!on) return;
      archive.value = [];
      isArchiveLoaded.value = false;
      archiveError.value = null;
      fetchArchive();
    },
    { immediate: true },
  );
  // Events come in bursts, as the board's own reload expects, and only the open page needs the list.
  const refetch = useDebounce(() => {
    if (archived.value && isOpen.value) fetchArchive();
  }, 150);
  watch([pulse, reloaded], refetch);
  // A return to the page fetches the list again, unless the fetch the page began with is still running.
  watch(isOpen, (open) => {
    if (open && archived.value && !isFetchingArchive.value) fetchArchive();
  });
};

/**
 * Provides the Tickets page's search text, filters, sort and Show archived switch, kept in this browser (the text is
 * not), with the rows they leave, the count, the menus that change them and the rules that order the table. While the
 * switch is on and the page is open, a live event fetches the archived list again once the burst of events settles.
 *
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   filters: { type: string[], priority: string[], assignee: string[], label: string[], due: string[], sprint: string[], column: string[], epic: string[] },
 *   sortBy: import('vue').Ref<{ key: string, order: 'asc' | 'desc' }[]>,
 *   itemsPerPage: import('vue').Ref<number>,
 *   itemsPerPageOptions: number[],
 *   archived: import('vue').Ref<boolean>,
 *   menus: import('vue').ComputedRef<{ key: string, label: string, options: object[], noDataText?: string, searchable?: boolean, searchAriaLabel?: string }[]>,
 *   anyMenuFilter: import('vue').ComputedRef<boolean>,
 *   clear: () => void,
 *   clearAll: () => void,
 *   rows: import('vue').ComputedRef<object[]>,
 *   count: import('vue').ComputedRef<string>,
 *   hasAny: import('vue').ComputedRef<boolean>,
 *   archiveError: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   isFetchingArchive: import('vue').Ref<boolean>,
 *   isArchivePending: import('vue').ComputedRef<boolean>,
 *   isOpen: import('vue').Ref<boolean>,
 *   retryArchive: () => Promise<void>,
 *   customKeySort: Record<string, (a: string, b: string) => number>,
 *   sortItems: import('vue').ComputedRef<object[]>,
 *   pickSort: (key: string) => void,
 *   sortSaid: import('vue').ComputedRef<string>,
 *   extraItems: import('vue').ComputedRef<object[]>,
 *   pickExtra: (key: string) => void,
 * }} The search text, the values chosen in each menu, the sort, the page size, the page sizes on offer (25, 50 or 100),
 *   the switch, the menus (seven, or six while sprints are off), whether any menu narrows the list, the calls that empty
 *   them, the tickets that pass, the sentence that counts them, whether any ticket is listed, the archived fetch's
 *   error, whether that fetch is running, whether the switch is on and the first archived list has not answered,
 *   whether the Tickets page is on screen (the page sets it), the retry of the fetch, the comparisons for the table's
 *   sortable columns, the sort menu's rows (without Sprint while sprints are off) and its pick, the sentence that says
 *   the sort, and the extra row of the phone menu with its pick.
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
    itemsPerPage,
    itemsPerPageOptions: ITEMS_PER_PAGE_OPTIONS,
    archived,
    menus,
    anyMenuFilter,
    clear,
    clearAll,
    rows,
    count,
    hasAny,
    archiveError,
    isFetchingArchive,
    isArchivePending,
    isOpen,
    retryArchive: fetchArchive,
    customKeySort,
    sortItems,
    pickSort,
    sortSaid,
    extraItems,
    pickExtra,
  };
};
