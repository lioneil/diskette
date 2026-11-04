import { onBeforeUnmount, ref } from 'vue';

const MIN_WORKING = 800;

/**
 * Provides the Retry now button's state: working for at least MIN_WORKING ms after a click, so a retry that fails at
 * once still reads as an attempt.
 *
 * @param {() => void} onRetry - Starts the attempt; the banner unmounts when it succeeds.
 * @returns {{
 *   isWorking: import('vue').Ref<boolean>,
 *   retry: () => void,
 * }} Whether the button is working, and the function that starts the attempt (it does nothing while the button is
 *   working).
 */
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
