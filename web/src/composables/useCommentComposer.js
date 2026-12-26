import { computed, nextTick, ref } from 'vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * Provides the composer of a new comment: whether its editor is open, and the viewer it is written as.
 *
 * @param {object} elements - The parts of the composer.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} elements.button - The Add a comment button,
 *   while the editor is closed.
 * @param {import('vue').Ref<{ focus: () => void } | null>} elements.editor - The editor, while it is open.
 * @returns {{
 *   handle: import('vue').ComputedRef<string>,
 *   isOpen: import('vue').Ref<boolean>,
 *   open: () => Promise<void>,
 *   close: () => Promise<void>,
 *   focus: () => void,
 * }} The viewer's handle (empty when none is set), whether the editor is open, the function that opens it, the function
 *   that closes it and returns the focus to the button, and the function that focuses the composer: its button, or the
 *   text while the editor is open.
 */
export const useCommentComposer = ({ button, editor }) => {
  const { meta } = useMeta();
  const handle = computed(() => meta.value?.me?.handle ?? '');
  const isOpen = ref(false);

  const focus = () => {
    if (isOpen.value) editor.value?.focus();
    else button.value?.focus();
  };

  const open = async () => {
    // Loaded before the editor shows, so its frame never stands empty while the chunk is fetched.
    await import('@/composables/useEditorKit.js');
    isOpen.value = true;
  };

  const close = async () => {
    isOpen.value = false;
    await nextTick();
    focus();
  };

  return { handle, isOpen, open, close, focus };
};
