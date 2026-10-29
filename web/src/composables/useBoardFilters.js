import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { DEFAULT_FILTERS, NONE, PRIORITY_RANK } from '@/lib/boardView.js';
import { cap } from '@/lib/text.js';

const SORTS = [
  { key: 'manual', label: 'Manual order' },
  { key: 'priority', label: 'Priority' },
  { key: 'code', label: 'Code' },
  { key: 'updated', label: 'Recently updated' },
];

// The filter menus, the count they produce, and the sort choices of the board's toolbar.
export function useBoardFilters() {
  const { tickets } = useBoard();
  const { text, filters, sort, viewColumns } = useBoardView();

  // The values a menu offers: those on the board now, plus any chosen earlier that no ticket has any more.
  function values(key, pick) {
    const set = new Set();
    for (const t of tickets.value) for (const v of pick(t)) if (v) set.add(v);
    for (const v of filters[key]) if (v !== NONE) set.add(v);
    return [...set];
  }

  const byName = (a, b) => a.localeCompare(b);
  const menus = computed(() => [
    {
      key: 'type',
      label: 'Type',
      options: values('type', (t) => [t.type]).sort(byName).map((v) => ({ value: v, label: cap(v) })),
    },
    {
      key: 'priority',
      label: 'Priority',
      options: values('priority', (t) => [t.priority])
        .sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99))
        .map((v) => ({ value: v, label: v })),
    },
    {
      key: 'assignee',
      label: 'Assignee',
      options: [
        ...values('assignee', (t) => [t.assignee]).sort(byName).map((v) => ({ value: v, label: v, handle: v })),
        { value: NONE, label: 'Unassigned', nobody: true },
      ],
    },
    {
      key: 'label',
      label: 'Label',
      options: values('label', (t) => t.labels ?? []).sort(byName).map((v) => ({ value: v, label: v })),
    },
    {
      key: 'sprint',
      label: 'Sprint',
      options: [
        ...values('sprint', (t) => [t.sprint]).sort(byName).map((v) => ({ value: v, label: v })),
        { value: NONE, label: 'No sprint' },
      ],
    },
  ]);

  const anyMenuFilter = computed(() => Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length));
  const filtering = computed(() => anyMenuFilter.value || text.value.trim() !== '');

  const total = computed(() => {
    const names = new Set(viewColumns.value.map((c) => c.name));
    return tickets.value.filter((t) => names.has(t.column)).length;
  });
  const shown = computed(() => viewColumns.value.reduce((n, c) => n + c.tickets.length, 0));
  const count = computed(() => (filtering.value ? `${shown.value} of ${total.value} tickets` : `${total.value} tickets`));

  function clear() {
    for (const k of Object.keys(DEFAULT_FILTERS)) filters[k] = [];
  }

  // The next selection of a menu: the current one without value when it holds it, with value added otherwise.
  function nextValues(current, value) {
    return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  }

  // The entries of one menu: its options, each marked when the selection holds it.
  const menuItems = (options, current) =>
    options.map((o) => ({
      key: o.value,
      label: o.label,
      handle: o.handle,
      nobody: o.nobody,
      checked: current.includes(o.value),
    }));

  const sortItems = computed(() => SORTS.map((s) => ({ ...s, checked: sort.field === s.key })));
  const sortLabel = computed(() => SORTS.find((s) => s.key === sort.field)?.label ?? SORTS[0].label);

  function pickSort(key) {
    sort.field = key;
  }

  return { menus, anyMenuFilter, filtering, count, clear, nextValues, menuItems, sortItems, sortLabel, pickSort };
}
