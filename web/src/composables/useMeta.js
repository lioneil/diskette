import { computed, ref } from 'vue';
import { getMeta } from '@/api/meta.js';

// One copy for the whole app: the board, the palette and the live updates share it.
const meta = ref(null);
// Whether this board may change tickets: the server says no to a board opened from another device.
const canWrite = computed(() => meta.value?.can_write === true);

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

export const useMeta = () => {
  return { meta, loadMeta, canWrite };
};
