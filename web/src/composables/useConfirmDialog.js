import { computed, markRaw, ref } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

// The app's one confirm dialog. ask shows it and resolves true when the user confirms, and false when they cancel or
// close it. typed, when set, is the text to type before the confirm button works, such as a ticket's code. items, when
// given, are tickets as { code, title, points } that the dialog lists under its question. art, when set, is an
// illustration component shown above a centered title and message. icon, when set, is a component shown
// before the action label. actionColor, when set, is the color of the confirm button, primary by default, such as
// error for a deletion. subject, when set, is a panel describing what is confirmed, as { name, badges, text,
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
  actionColor = 'primary',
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
    actionColor,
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

// Adds what arrived after the question was asked, and only to that question: another one may be open by now.
const amend = (title, patch) => {
  if (request.value?.title === title) request.value = { ...request.value, ...patch };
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

/**
 * Provides the app's one confirm dialog.
 *
 * @returns {{
 *   request: import('vue').Ref<{ title: string, message: string, action: string, actionColor: import('@/props/makeColorProps.js').Color, cancel: string, typed: string, items: { code: string, title: string, points?: number }[], art: import('vue').Component | null, icon: import('vue').Component | null, subject: { name: string, badges?: string[], text?: string, facts?: { label: string, value: string, note?: string }[], empty?: string, listLabel?: string } | null } | null>,
 *   typedText: import('vue').Ref<string>,
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   ready: import('vue').ComputedRef<boolean>,
 *   ask: (options: { title: string, message: string, action: string, actionColor?: import('@/props/makeColorProps.js').Color, cancel?: string, typed?: string, items?: { code: string, title: string, points?: number }[], art?: import('vue').Component | null, icon?: import('vue').Component | null, subject?: { name: string, badges?: string[], text?: string, facts?: { label: string, value: string, note?: string }[], empty?: string, listLabel?: string } | null }) => Promise<boolean>,
 *   amend: (title: string, patch: { message?: string, items?: { code: string, title: string, points?: number }[] }) => void,
 *   confirm: () => void,
 *   cancel: () => void,
 * }} The question being asked (null when none), the text typed so far, whether the dialog is open, whether the
 *   confirm button works, the function that shows the dialog and resolves true when the user confirms and false when
 *   they cancel or close it, the function that changes the open question when it has that title, and the functions that
 *   confirm and cancel. In `ask`, `actionColor` is the color of the
 *   confirm button (`primary` by default), `typed` is the text to type before
 *   the confirm button works, such as a ticket's code, `items` are tickets the dialog lists under its question, `art`
 *   is an illustration shown above a centered title and message, `icon` is shown before the action label, and
 *   `subject` is a panel describing what is confirmed, with the items listed inside it under `listLabel` as their
 *   accessible name, or the `empty` line when there are none.
 */
export const useConfirmDialog = () => {
  return { request, typedText, isOpen, ready, ask, amend, confirm, cancel };
};
