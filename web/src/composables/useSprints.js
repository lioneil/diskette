import { computed, ref } from 'vue';
import { listSprints } from '@/api/sprints.js';

// The project's sprints, loaded once and shared by the drawer's Sprint menu and the New ticket modal, which offer the
// planned and active ones. A failed load, and one a newer request overtook, are tried again by the next call.
/** @type {import('vue').Ref<import('@/api/sprints.js').Sprint[]>} */
const sprints = ref([]);
/** @type {import('vue').Ref<import('@/api/client.js').ApiError | null>} */
const error = ref(null);
/** @type {import('vue').Ref<boolean>} */
const isLoaded = ref(false);
/** @type {import('vue').ComputedRef<import('@/api/sprints.js').Sprint | null>} */
const active = computed(() => sprints.value.find((sprint) => sprint.state === 'active') ?? null);
let loading = null;
// The request `loading` made. Once a newer request has overtaken it, its answer will be ignored.
let loadingRequest = 0;
let latest = 0;

/**
 * Keeps a fetched list as the shared one and clears the last failure.
 *
 * @param {import('@/api/sprints.js').Sprint[]} list - The sprints the server answered.
 * @returns {void}
 */
const accept = (list) => {
  sprints.value = list;
  isLoaded.value = true;
  error.value = null;
};

// Awaits the list for the numbered request, keeping a failure in `error` and letting the next load try again.
const fetchSprints = async (request) => {
  try {
    const list = await listSprints();
    if (request === latest) accept(list);
  } catch (e) {
    loading = null;
    error.value = e;
  }
};

/**
 * Loads the sprints once, and again on the next call after a failure, or after a newer request overtook the load before
 * any load succeeded. A response older than the latest request is ignored. A failure is kept in `error`.
 *
 * @returns {Promise<void>} Resolves when the load has finished.
 */
const loadSprints = () => {
  if (loading && (isLoaded.value || loadingRequest === latest)) return loading;
  loadingRequest = ++latest;
  loading = fetchSprints(loadingRequest);
  return loading;
};

/**
 * Fetches the sprints again, and keeps the old list when the request fails. A response older than the latest request
 * is ignored. A failure is kept in `error`.
 *
 * @returns {Promise<void>} Resolves when the request has finished.
 */
const reloadSprints = async () => {
  const request = ++latest;
  try {
    const list = await listSprints();
    if (request === latest) accept(list);
  } catch (e) {
    error.value = e;
  }
};

/**
 * The shared sprint list and the calls that load it.
 *
 * @returns {{
 *   sprints: import('vue').Ref<import('@/api/sprints.js').Sprint[]>,
 *   active: import('vue').ComputedRef<import('@/api/sprints.js').Sprint | null>,
 *   isLoaded: import('vue').Ref<boolean>,
 *   error: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   loadSprints: () => Promise<void>,
 *   reloadSprints: () => Promise<void>,
 * }} The sprints, the active one, whether a load has ever succeeded, the last failure, and the load and reload calls.
 */
export const useSprints = () => {
  return { sprints, active, isLoaded, error, loadSprints, reloadSprints };
};
