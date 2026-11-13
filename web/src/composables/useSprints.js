import { computed, ref } from 'vue';
import { listSprints } from '@/api/sprints.js';

// The project's sprints, loaded once and shared by the drawer's Sprint menu and the New ticket modal, which offer the
// planned and active ones. A failed load, and one a newer request overtook before any load succeeded, are tried again
// by the next call.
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
// The newest request's answer. A caller waits for it, so the list it reads afterwards is the newest one.
let newest = Promise.resolve();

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

// Awaits the list for the numbered request, keeping a failure in `error`. A failed load lets the next call try again,
// unless a newer load has taken its place.
const fetchSprints = async (request) => {
  try {
    const list = await listSprints();
    if (request === latest) accept(list);
  } catch (e) {
    if (request === loadingRequest) loading = null;
    error.value = e;
  }
};

/**
 * Waits for an answer, then for the answer of each request sent while it waited.
 *
 * @param {Promise<void>} answer - The answer of a request.
 * @returns {Promise<void>} Resolves when the newest request has answered.
 */
const untilNewest = async (answer) => {
  await answer;
  if (answer !== newest) await untilNewest(newest);
};

/**
 * Loads the sprints once, and again on the next call after a failure, or after a newer request overtook the load before
 * any load succeeded. A response older than the latest request is ignored. A failure is kept in `error`.
 *
 * @returns {Promise<void>} Resolves once the newest request has answered.
 */
const loadSprints = () => {
  if (loading && (isLoaded.value || loadingRequest === latest)) return loading;
  loadingRequest = ++latest;
  newest = fetchSprints(loadingRequest);
  loading = untilNewest(newest);
  return loading;
};

/**
 * Fetches the sprints again, and keeps the old list when the request fails. A response older than the latest request
 * is ignored. A failure is kept in `error`.
 *
 * @returns {Promise<void>} Resolves once the newest request has answered.
 */
const reloadSprints = () => {
  newest = fetchSprints(++latest);
  return untilNewest(newest);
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
