import { ref, watch } from 'vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// A change arriving makes the live status icon pulse three times.
export const useLivePulse = () => {
  const { pulse } = useLiveUpdates();
  const isRinging = ref(false);
  let timer;
  watch(pulse, () => {
    isRinging.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      isRinging.value = false;
    }, 4050);
  });
  return { isRinging };
};
