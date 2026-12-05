import { ref } from 'vue';

const toasts = ref([]);
let next = 0;

const SHORT = 2600;
const LONG = 8000;
const timers = new Map();
const holds = new Map();

const find = (id) => toasts.value.find((x) => x.id === id);

// Starts the toast's leave, and removes it once it has faded.
const dismiss = (id) => {
  clearTimeout(timers.get(id));
  timers.delete(id);
  holds.delete(id);
  const t = find(id);
  if (!t || t.leaving) return;
  t.leaving = true;
  setTimeout(() => {
    toasts.value = toasts.value.filter((x) => x.id !== id);
  }, 250);
};

const arm = (id) => {
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => dismiss(id), find(id)?.action || find(id)?.long ? LONG : SHORT),
  );
};

// Keeps a toast on screen while the pointer is over it or focus is inside it, each being a source.
const pause = (id, source) => {
  if (!holds.has(id)) holds.set(id, new Set());
  holds.get(id).add(source);
  clearTimeout(timers.get(id));
};

// Starts the toast's time again once no source holds it.
const resume = (id, source) => {
  const sources = holds.get(id);
  if (!sources) return;
  sources.delete(source);
  if (sources.size === 0 && find(id)) arm(id);
};

// Closes the toast and runs its action.
const perform = (id) => {
  const action = find(id)?.action;
  dismiss(id);
  action?.run();
};

// Shows a message for a few seconds. A kind is success, info or warning. An action, { label, run }, is a button on the
// toast and keeps it for 8 seconds; the toast waits while it is held and goes when the action has run. long keeps a
// toast with no action for 8 seconds too, for a message the reader has to act on.
const toast = (message, kind = 'success', options = {}) => {
  const id = ++next;
  toasts.value.push({
    id,
    message,
    kind,
    leaving: false,
    action: options?.action ?? null,
    long: options?.long ?? false,
  });
  arm(id);
};

/**
 * The toasts on screen and the way to show one.
 *
 * @returns {{
 *   toasts: import('vue').Ref<object[]>,
 *   toast: (message: string, kind?: string, options?: { action?: { label: string, run: () => void }, long?: boolean }) => void,
 *   pause: (id: number, source: string) => void,
 *   resume: (id: number, source: string) => void,
 *   dismiss: (id: number) => void,
 *   perform: (id: number) => void,
 * }} The list, the function that adds a toast, and the functions the toaster calls to hold, release and close one, and to run its action.
 */
export const useToast = () => {
  return { toasts, toast, pause, resume, dismiss, perform };
};
