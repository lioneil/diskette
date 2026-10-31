import { computed, ref } from 'vue';
import { listSprints } from '@/api/sprints.js';

// The project's sprints, loaded once and shared by the drawer's Sprint menu and the New ticket modal, which offer the
// planned and active ones. A failed load is tried again by the next call.
/** @type {import('vue').Ref<object[]>} */
const sprints = ref([]);
/** @type {import('vue').ComputedRef<object | null>} */
const active = computed(() => sprints.value.find((sprint) => sprint.state === 'active') ?? null);
let loading = null;
let latest = 0;

/**
 * Loads the sprints once, and again on the next call after a failure. A response older than the latest request is
 * ignored.
 * @returns {Promise<void>} Resolves when the list is loaded.
 */
function loadSprints() {
  const request = ++latest;
  loading ??= listSprints()
    .then((list) => {
      if (request === latest) sprints.value = list;
    })
    .catch(() => {
      loading = null;
    });
  return loading;
}

/**
 * Fetches the sprints again, and keeps the old list when the request fails. A response older than the latest request
 * is ignored.
 * @returns {Promise<void>} Resolves when the request has finished.
 */
function reloadSprints() {
  const request = ++latest;
  return listSprints()
    .then((list) => {
      if (request === latest) sprints.value = list;
    })
    .catch(() => {});
}

/**
 * The shared sprint list and the calls that load it.
 * @returns {{
 *   sprints: import('vue').Ref<object[]>,
 *   active: import('vue').ComputedRef<object | null>,
 *   loadSprints: () => Promise<void>,
 *   reloadSprints: () => Promise<void>,
 * }} The sprints, the active one, and the load and reload calls.
 */
export function useSprints() {
  return { sprints, active, loadSprints, reloadSprints };
}
