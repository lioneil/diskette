import { computed } from 'vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * Provides the viewer's identity from the board's meta: the handle and the name, each empty when none is set.
 *
 * @returns {{
 *   handle: import('vue').ComputedRef<string>,
 *   name: import('vue').ComputedRef<string>,
 * }} The viewer's handle and name.
 */
export const useUserMenuIdentity = () => {
  const { meta } = useMeta();
  const handle = computed(() => meta.value?.me?.handle ?? '');
  const name = computed(() => meta.value?.me?.name ?? '');
  return { handle, name };
};
