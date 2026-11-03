import { computed, ref } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { useMeta } from './useMeta.js';

// How a column looks: a known column gets its own dot; any other column is neutral.
const DOTS = {
  backlog: 'var(--secondary)',
  todo: 'var(--info)',
  'in-progress': 'var(--accent)',
  review: 'var(--warning)',
  done: 'var(--success)',
};

const columnDot = (name) => DOTS[name] || 'var(--secondary)';

const columnTitle = (name) => {
  const words = name.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const tickets = ref([]);
const error = ref(null);

const { meta, loadMeta } = useMeta();
const columns = computed(() => meta.value?.columns ?? []);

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

export const useBoard = () => {
  return { columns, tickets, error, load, columnDot, columnTitle };
};
