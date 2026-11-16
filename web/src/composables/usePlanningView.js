import { computed, effectScope, reactive, watch } from 'vue';
import { PREFERENCES } from '@/preferences.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';
import { useTicketView } from '@/composables/useTicketView.js';

const { NONE, PRIORITY_RANK, compareCodes, menuValues } = useTicketView();

const STORAGE_KEY = PREFERENCES.planningView;

/** @type {{ key: string, label: string, natural: 'asc' | 'desc' }[]} */
const FIELDS = [
  { key: 'planning', label: 'Planning order', natural: 'asc' },
  { key: 'priority', label: 'Priority', natural: 'asc' },
  { key: 'points', label: 'Points', natural: 'asc' },
  { key: 'type', label: 'Type', natural: 'asc' },
  { key: 'assignee', label: 'Assignee', natural: 'asc' },
  { key: 'code', label: 'Code', natural: 'asc' },
  { key: 'updated', label: 'Last update', natural: 'desc' },
];
const DEFAULT_FILTERS = { type: [], priority: [], assignee: [], label: [], column: [], epic: [] };
/** @type {{ field: string, direction: 'asc' | 'desc', doneLast: boolean }} */
const DEFAULT_SORT = { field: 'planning', direction: 'asc', doneLast: true };

const filters = reactive(structuredClone(DEFAULT_FILTERS));
const sort = reactive({ ...DEFAULT_SORT });

// Restores the saved filters and sort, keeping only what is readable. Storage that throws or holds something
// unreadable leaves the defaults.
const restore = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return;
    for (const key of Object.keys(DEFAULT_FILTERS)) {
      const list = saved.filters?.[key];
      if (Array.isArray(list) && list.every((v) => typeof v === 'string')) filters[key] = list;
    }
    if (FIELDS.some((f) => f.key === saved.sort?.field)) sort.field = saved.sort.field;
    if (saved.sort?.direction === 'asc' || saved.sort?.direction === 'desc') sort.direction = saved.sort.direction;
    if (typeof saved.sort?.doneLast === 'boolean') sort.doneLast = saved.sort.doneLast;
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

// The value a field sorts by, or null when the ticket has none. Rows arrive in planning order, so a tie keeps it.
const KEY = {
  planning: (t) => t.rank ?? null,
  priority: (t) => PRIORITY_RANK[t.priority] ?? null,
  points: (t) => t.points ?? null,
  type: (t) => t.type || null,
  assignee: (t) => t.assignee || null,
  code: (t) => t.code,
  updated: (t) => {
    const ms = Date.parse(t.updated || '');
    return Number.isNaN(ms) ? null : ms;
  },
};

const compareKeys = (field, a, b) => {
  if (field === 'code') return compareCodes(a, b);
  if (typeof a === 'string') return a.localeCompare(b);
  return a - b;
};

// Missing values go last in both directions; ties keep the order the rows arrived in.
const orderPart = (rows, field, direction) => {
  const sign = direction === 'desc' ? -1 : 1;
  return rows
    .map((t, i) => ({ t, i, k: KEY[field](t) }))
    .sort((a, b) => {
      if (a.k === null && b.k === null) return a.i - b.i;
      if (a.k === null) return 1;
      if (b.k === null) return -1;
      return sign * compareKeys(field, a.k, b.k) || a.i - b.i;
    })
    .map((x) => x.t);
};

const orderRows = (rows, isResolved, by = sort) => {
  if (!by.doneLast) return orderPart(rows, by.field, by.direction);
  return [
    ...orderPart(
      rows.filter((t) => !isResolved(t)),
      by.field,
      by.direction,
    ),
    ...orderPart(rows.filter(isResolved), by.field, by.direction),
  ];
};

const field = computed(() => FIELDS.find((f) => f.key === sort.field));
const sortLabel = computed(() => field.value.label);
const sortName = computed(() =>
  sort.field === 'planning' && sort.direction === 'desc' ? `${sortLabel.value}, descending` : sortLabel.value,
);
const sortSaid = computed(() => {
  const direction = sort.direction === 'asc' ? 'ascending' : 'descending';
  return `Sorted by ${sortLabel.value}, ${direction}${sort.doneLast ? ', Done last' : ''}`;
});
const canReorder = computed(() => sort.field === 'planning' && sort.direction === 'asc');

const sortItems = computed(() => [
  ...FIELDS.map((f) => ({ key: f.key, label: f.label, role: 'menuitemradio', checked: sort.field === f.key })),
  { separator: true },
  { key: 'asc', label: 'Ascending', role: 'menuitemradio', checked: sort.direction === 'asc', skipStep: true },
  { key: 'desc', label: 'Descending', role: 'menuitemradio', checked: sort.direction === 'desc', skipStep: true },
  { separator: true },
  { key: 'done-last', label: 'Done last', role: 'menuitemcheckbox', checked: sort.doneLast },
]);

const pickSort = (key) => {
  const chosen = FIELDS.find((f) => f.key === key);
  if (chosen) {
    sort.field = chosen.key;
    sort.direction = chosen.natural;
  } else if (key === 'asc' || key === 'desc') sort.direction = key;
  else if (key === 'done-last') sort.doneLast = !sort.doneLast;
};

const clear = () => {
  for (const k of Object.keys(DEFAULT_FILTERS)) filters[k] = [];
};

// The watcher is shared by every caller, so it runs once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Creates the watcher on the shared state, once, inside the detached scope. */
const wire = () => {
  watch([filters, sort], save, { deep: true });
};

/**
 * Provides the Planning page's filters and sort, kept in this browser, with the menus that change them and the rule
 * that orders its rows.
 *
 * @returns {{
 *   filters: { type: string[], priority: string[], assignee: string[], label: string[], column: string[], epic: string[] },
 *   sort: { field: string, direction: 'asc' | 'desc', doneLast: boolean },
 *   menus: import('vue').ComputedRef<{ key: string, label: string, options: { value: string, label: string, prio?: string, handle?: string, nobody?: boolean }[] }[]>,
 *   anyMenuFilter: import('vue').ComputedRef<boolean>,
 *   toggleEpic: (code: string) => void,
 *   clear: () => void,
 *   sortItems: import('vue').ComputedRef<object[]>,
 *   sortLabel: import('vue').ComputedRef<string>,
 *   sortName: import('vue').ComputedRef<string>,
 *   sortSaid: import('vue').ComputedRef<string>,
 *   pickSort: (key: string) => void,
 *   canReorder: import('vue').ComputedRef<boolean>,
 *   orderRows: (rows: object[], isResolved: (ticket: object) => boolean, by?: { field: string, direction: 'asc' | 'desc', doneLast: boolean }) => object[],
 *   DEFAULT_SORT: { field: string, direction: 'asc' | 'desc', doneLast: boolean },
 * }} The values chosen in each filter menu, the sort, the menus with the values each offers (the tickets' own, plus
 *   any chosen earlier that is gone, and the Epic menu's epics as code and title), whether any menu has a value
 *   chosen, the function that adds or removes an epic's code in the Epic filter, the function that empties every menu, the
 *   rows of the sort menu, the sort field's label, the sort's name, the sentence that says the sort, the function that
 *   applies a choice from the sort menu, whether rows may be reordered by hand, the function that orders rows by the
 *   sort (or by another one passed in, with the resolved rows last while Done last is on), and the sort a fresh view
 *   starts with.
 */
export const usePlanningView = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const { tickets, columns, columnTitle } = useBoard();
  const { cap } = useFormat();
  const { epics } = usePlanningEpics();

  // Epics are not on the Planning page, so a value only an epic has is not offered.
  const values = (key, pick) =>
    menuValues(
      tickets.value.filter((t) => t.type !== 'epic'),
      filters[key],
      pick,
    );
  const byName = (a, b) => a.localeCompare(b);

  const menus = computed(() => {
    const names = columns.value.filter((c) => !c.hidden).map((c) => c.name);
    const gone = filters.column.filter((v) => !names.includes(v));
    const epicCodes = epics.value.map((t) => t.code);
    const epicGone = filters.epic.filter((v) => !epicCodes.includes(v));
    return [
      {
        key: 'type',
        label: 'Type',
        options: values('type', (t) => [t.type])
          .sort(byName)
          .map((v) => ({ value: v, label: cap(v) })),
      },
      {
        key: 'priority',
        label: 'Priority',
        options: values('priority', (t) => [t.priority])
          .sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99))
          .map((v) => ({ value: v, label: v, prio: v.toLowerCase() })),
      },
      {
        key: 'assignee',
        label: 'Assignee',
        options: [
          ...values('assignee', (t) => [t.assignee])
            .sort(byName)
            .map((v) => ({ value: v, label: v, handle: v })),
          { value: NONE, label: 'Unassigned', nobody: true },
        ],
      },
      {
        key: 'label',
        label: 'Label',
        options: values('label', (t) => t.labels ?? [])
          .sort(byName)
          .map((v) => ({ value: v, label: v })),
      },
      {
        key: 'column',
        label: 'Column',
        options: [...names, ...gone].map((v) => ({ value: v, label: columnTitle(v) })),
      },
      {
        key: 'epic',
        label: 'Epic',
        options: [
          ...epics.value.map((t) => ({ value: t.code, label: `${t.code} ${t.title}` })),
          ...epicGone.map((v) => ({ value: v, label: v })),
        ],
      },
    ];
  });

  const toggleEpic = (code) => {
    filters.epic = filters.epic.includes(code) ? filters.epic.filter((c) => c !== code) : [...filters.epic, code];
  };

  const anyMenuFilter = computed(() => Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length));

  return {
    filters,
    sort,
    menus,
    anyMenuFilter,
    toggleEpic,
    clear,
    sortItems,
    sortLabel,
    sortName,
    sortSaid,
    pickSort,
    canReorder,
    orderRows,
    DEFAULT_SORT,
  };
};
