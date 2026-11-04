import { computed, nextTick, ref } from 'vue';

// Which dialog is open, one at a time. The element focused before the first dialog opened gets focus
// back when the dialog closes, so a dialog opened from inside another returns to the original opener.
const active = ref(null);
const isAnyOpen = computed(() => active.value !== null);
let opener = null;

const open = (name) => {
  if (!active.value) opener = document.activeElement;
  active.value = name;
};

const close = ({ restore = true } = {}) => {
  active.value = null;
  if (!restore) return;
  nextTick(() => {
    if (opener?.isConnected && opener !== document.body) opener.focus();
  });
};

/**
 * Provides which dialog is open, one at a time. The element focused before the first dialog opened gets focus back when
 * the dialog closes, so a dialog opened from inside another returns to the original opener.
 *
 * @returns {{
 *   active: import('vue').Ref<string | null>,
 *   isAnyOpen: import('vue').ComputedRef<boolean>,
 *   open: (name: string) => void,
 *   close: (options?: { restore?: boolean }) => void,
 * }} The name of the open dialog (null when none is open), whether any dialog is open, the function that opens a dialog
 *   by name, and the function that closes the open one and, unless restore is false, gives focus back to the opener.
 */
export const useOverlay = () => {
  return { active, isAnyOpen, open, close };
};
