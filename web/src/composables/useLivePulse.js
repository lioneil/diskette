import { onScopeDispose, ref, watch } from 'vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/**
 * Provides the state of the live status icon: a change arriving makes it pulse three times.
 *
 * @returns {{
 *   isRinging: import('vue').Ref<boolean>,
 * }} Whether the icon is pulsing.
 */
export const useLivePulse = () => {
  const { pulse, lastPage } = useLiveUpdates();
  const isRinging = ref(false);
  let timer;
  watch([pulse, lastPage], () => {
    isRinging.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      isRinging.value = false;
    }, 4050);
  });
  onScopeDispose(() => clearTimeout(timer));
  return { isRinging };
};
