import { computed, ref } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

// The app's one confirm dialog. ask shows it and resolves true when the user confirms, and false when they cancel or
// close it. typed, when set, is the text to type before the confirm button works, such as a ticket's code. items, when
// given, are tickets as { code, title, points } that the dialog lists between its title and its message.
const request = ref(null);
const typedText = ref('');
let settle = null;

const { active, open, close } = useOverlay();
const isOpen = computed(() => active.value === 'confirm' && request.value !== null);
const ready = computed(() => !request.value?.typed || typedText.value === request.value.typed);

function ask({ title, message, action, cancel = 'Cancel', typed = '', items = [] }) {
  settle?.(false);
  request.value = { title, message, action, cancel, typed, items };
  typedText.value = '';
  open('confirm');
  return new Promise((resolve) => {
    settle = resolve;
  });
}

function finish(ok) {
  const done = settle;
  settle = null;
  request.value = null;
  close();
  done?.(ok);
}

const confirm = () => ready.value && finish(true);
const cancel = () => finish(false);

export function useConfirm() {
  return { request, typedText, isOpen, ready, ask, confirm, cancel };
}
