import { computed } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { useNewVersion } from '@/composables/useNewVersion.js';

/**
 * Provides the versions About shows, and asks the server for them again each time About comes on screen.
 *
 * @returns {{
 *   version: import('vue').ComputedRef<string>,
 *   newerVersion: import('vue').ComputedRef<string>,
 * }} The running version and the newer release's, each empty when the server reports none.
 */
export const useAboutDetails = () => {
  const { meta, loadMeta } = useMeta();
  const { version } = useNewVersion();
  // A board left open for days learns of a newer release here. A failed fetch keeps what was loaded before.
  loadMeta(true).catch(() => {});
  return {
    version,
    newerVersion: computed(() => meta.value?.newer_version ?? ''),
  };
};
