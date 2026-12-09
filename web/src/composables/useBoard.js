import { computed, ref } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { useMeta } from './useMeta.js';
import { usePlanningRanks } from './usePlanningRanks.js';

// How a column looks: a known column gets its own dot; any other column is neutral.
const DOTS = {
  backlog: 'var(--lane-backlog)',
  todo: 'var(--lane-todo)',
  'in-progress': 'var(--lane-in-progress)',
  review: 'var(--lane-review)',
  done: 'var(--lane-done)',
};

const columnDot = (name) => DOTS[name] || 'var(--secondary)';

const columnTitle = (name) => {
  const words = name.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** @type {import('vue').Ref<import('@/api/tickets.js').Ticket[]>} */
const tickets = ref([]);
/** @type {import('vue').Ref<import('@/api/client.js').ApiError | null>} */
const error = ref(null);

const { meta, loadMeta } = useMeta();
const columns = computed(() => meta.value?.columns ?? []);
const { byRank } = usePlanningRanks();
const ordered = computed(() => [...tickets.value].sort(byRank));
const resolvedColumns = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
const hiddenColumns = computed(() => new Set(columns.value.filter((c) => c.hidden).map((c) => c.name)));
const startedColumns = computed(() => new Set(columns.value.filter((c) => c.started).map((c) => c.name)));
const isResolved = (name) => resolvedColumns.value.has(name);
const isStarted = (name) => startedColumns.value.has(name);
const isHidden = (name) => hiddenColumns.value.has(name);

// load({ fresh: true }) fetches the project's details again as well.
const load = async (options) => {
  error.value = null;
  try {
    const [, list] = await Promise.all([loadMeta(options?.fresh === true), listTickets()]);
    tickets.value = list;
  } catch (e) {
    error.value = e;
  }
};

/**
 * Provides the board's tickets and columns, with how they load and how a column looks. Calling `load({ fresh: true })`
 * fetches the project's details again as well. The tickets in the one order, which is every ticket by rank and then by
 * code with the ones with no rank last, are in `ordered`.
 *
 * @returns {{
 *   columns: import('vue').ComputedRef<import('@/api/meta.js').Column[]>,
 *   tickets: import('vue').Ref<import('@/api/tickets.js').Ticket[]>,
 *   ordered: import('vue').ComputedRef<import('@/api/tickets.js').Ticket[]>,
 *   error: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   load: (options?: { fresh?: boolean }) => Promise<void>,
 *   columnDot: (name: string) => string,
 *   columnTitle: (name: string) => string,
 *   isResolved: (name: string) => boolean,
 *   isHidden: (name: string) => boolean,
 *   isStarted: (name: string) => boolean,
 * }} The project's workflow columns, the tickets, the tickets in the one order, the error the last load ended with
 *   (null after a good one), the function that loads the tickets and the project's details, the function that returns
 *   the color of a column's dot (its own for a known column, neutral for any other), the function that turns a column's
 *   name into its title, and the functions that say whether a column is one the project marks resolved, such as done,
 *   or hidden. The function isStarted says whether a column is one the project marks started, a column whose tickets
 *   count as work under way. They follow the project's columns, so a computed that calls them updates when the columns
 *   load.
 */
export const useBoard = () => {
  return { columns, tickets, ordered, error, load, columnDot, columnTitle, isResolved, isHidden, isStarted };
};
