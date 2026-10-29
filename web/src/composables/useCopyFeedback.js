import { onBeforeUnmount, ref } from 'vue';

// Runs copy on a click, then holds done true for a moment once the clipboard has the text.
// copy is a function resolving to whether the copy worked, as useCopy's do.
export function useCopyFeedback(copy) {
  const done = ref(false);
  let timer = 0;

  async function onClick() {
    if (!(await copy())) return;
    done.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (done.value = false), 1200);
  }

  onBeforeUnmount(() => clearTimeout(timer));

  return { done, onClick };
}
