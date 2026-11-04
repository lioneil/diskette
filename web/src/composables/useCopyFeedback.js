import { onBeforeUnmount, ref } from 'vue';

/**
 * Runs a copy on a click, then holds `isCopied` true for a moment once the clipboard has the text.
 *
 * @param {() => Promise<boolean>} copy - Copies, resolving to whether the copy worked, as useClipboard's do.
 * @returns {{
 *   isCopied: import('vue').Ref<boolean>,
 *   onClick: () => Promise<void>,
 * }} Whether the text was just copied, and the click handler that copies.
 */
export const useCopyFeedback = (copy) => {
  const isCopied = ref(false);
  let timer = 0;

  const onClick = async () => {
    if (!(await copy())) return;
    isCopied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (isCopied.value = false), 1200);
  };

  onBeforeUnmount(() => clearTimeout(timer));

  return { isCopied, onClick };
};
