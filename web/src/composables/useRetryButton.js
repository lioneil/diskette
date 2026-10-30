import { onBeforeUnmount, ref } from 'vue';

const MIN_WORKING = 800;

// The Retry now button's state: working for at least MIN_WORKING ms after a click, so a retry that fails at once still
// reads as an attempt. onRetry starts the attempt; the banner unmounts when it succeeds.
export function useRetryButton(onRetry) {
  const working = ref(false);
  let timer = null;

  function retry() {
    if (working.value) return;
    working.value = true;
    timer = setTimeout(() => {
      working.value = false;
    }, MIN_WORKING);
    onRetry();
  }

  onBeforeUnmount(() => clearTimeout(timer));

  return { working, retry };
}
