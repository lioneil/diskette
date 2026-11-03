import { computed, markRaw, ref } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

// The app's one confirm dialog. ask shows it and resolves true when the user confirms, and false when they cancel or
// close it. typed, when set, is the text to type before the confirm button works, such as a ticket's code. items, when
// given, are tickets as { code, title, points } that the dialog lists under its question. art, when set, is an
// illustration component shown above a centered title and message. icon, when set, is a component shown
// before the action label. subject, when set, is a panel describing what is confirmed, as { name, badges, text,
// facts: [{ label, value, note }], empty, listLabel }, with the items listed inside it under listLabel as their
// accessible name, or the empty line when there are none.
const request = ref(null);
const typedText = ref('');
let settle = null;

const { active, open, close } = useOverlay();
const isOpen = computed(() => active.value === 'confirm' && request.value !== null);
const ready = computed(() => !request.value?.typed || typedText.value === request.value.typed);

const ask = ({
  title,
  message,
  action,
  cancel = 'Cancel',
  typed = '',
  items = [],
  art = null,
  icon = null,
  subject = null,
}) => {
  settle?.(false);
  request.value = {
    title,
    message,
    action,
    cancel,
    typed,
    items,
    art: art && markRaw(art),
    icon: icon && markRaw(icon),
    subject,
  };
  typedText.value = '';
  open('confirm');
  return new Promise((resolve) => {
    settle = resolve;
  });
};

const finish = (ok) => {
  const done = settle;
  settle = null;
  request.value = null;
  close();
  done?.(ok);
};

const confirm = () => ready.value && finish(true);
const cancel = () => finish(false);

export const useConfirmDialog = () => {
  return { request, typedText, isOpen, ready, ask, confirm, cancel };
};
