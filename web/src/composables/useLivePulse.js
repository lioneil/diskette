import { ref, watch } from 'vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// A change arriving makes the Live pill ring once.
export function useLivePulse() {
  const { pulse } = useLiveUpdates();
  const ringing = ref(false);
  let timer;
  watch(pulse, () => {
    ringing.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      ringing.value = false;
    }, 900);
  });
  return { ringing };
}
