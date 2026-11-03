import { onBeforeUnmount, ref } from 'vue';

const MIN_WORKING = 800;

// The Retry now button's state: working for at least MIN_WORKING ms after a click, so a retry that fails at once still
// reads as an attempt. onRetry starts the attempt; the banner unmounts when it succeeds.
export const useRetryButton = (onRetry) => {
  const isWorking = ref(false);
  let timer = null;

  const retry = () => {
    if (isWorking.value) return;
    isWorking.value = true;
    timer = setTimeout(() => {
      isWorking.value = false;
    }, MIN_WORKING);
    onRetry();
  };

  onBeforeUnmount(() => clearTimeout(timer));

  return { isWorking, retry };
};
