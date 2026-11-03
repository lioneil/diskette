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

export const useOverlay = () => {
  return { active, isAnyOpen, open, close };
};
