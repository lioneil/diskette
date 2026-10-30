import { ref, watch } from 'vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// A change arriving makes the live status icon pulse three times.
export function useLivePulse() {
  const { pulse } = useLiveUpdates();
  const ringing = ref(false);
  let timer;
  watch(pulse, () => {
    ringing.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      ringing.value = false;
    }, 4050);
  });
  return { ringing };
}
