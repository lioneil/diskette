import { computed, ref } from 'vue';
import { getMeta } from '@/api/meta.js';
import { useSprintDays } from '@/composables/useSprintDays.js';

// One copy for the whole app: the board, the palette and the live updates share it.
/** @type {import('vue').Ref<import('@/api/meta.js').Meta | null>} */
const meta = ref(null);
// Whether this board may change tickets: the server says no to a board opened from another device.
const canWrite = computed(() => meta.value?.can_write === true);
// The server's date. Before the meta loads it is the browser's date when it is first read.
const today = computed(() => meta.value?.today ?? useSprintDays().todayISO());

let pending = null;

// Fetches the description into meta, and clears the pending fetch once it has settled.
const fetchMeta = async () => {
  try {
    meta.value = await getMeta();
    return meta.value;
  } finally {
    pending = null;
  }
};

// Fetches the project's description once: a call while one is loaded or in flight reuses it, and a failed fetch is
// tried again by the next call. fresh fetches it again, for a reload after the page may have missed changes.
const loadMeta = (fresh = false) => {
  if (meta.value && !fresh) return Promise.resolve(meta.value);
  pending ??= fetchMeta();
  return pending;
};

/**
 * Provides one copy of the project's description for the whole app: the board, the palette and the live updates share
 * it.
 *
 * @returns {{
 *   meta: import('vue').Ref<import('@/api/meta.js').Meta | null>,
 *   loadMeta: (fresh?: boolean) => Promise<import('@/api/meta.js').Meta>,
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   today: import('vue').ComputedRef<string>,
 * }} The description (null until it loads), the function that fetches it once (a call while one is loaded or in flight
 *   reuses it, a failed fetch is tried again by the next call, and fresh fetches it again, for a reload after the page
 *   may have missed changes), and whether this board may change tickets (the server says no to a board opened from
 *   another device), and the server's date as YYYY-MM-DD (before the meta loads, the browser's date when it is first read).
 */
export const useMeta = () => {
  return { meta, loadMeta, canWrite, today };
};
