import { ref } from 'vue';

const toasts = ref([]);
let next = 0;

// Shows a message for a few seconds. A kind is success, info or warning.
function toast(message, kind = 'success') {
  const id = ++next;
  toasts.value.push({ id, message, kind, leaving: false });
  setTimeout(() => {
    const t = toasts.value.find((x) => x.id === id);
    if (t) t.leaving = true;
    setTimeout(() => {
      toasts.value = toasts.value.filter((x) => x.id !== id);
    }, 250);
  }, 2600);
}

export function useToast() {
  return { toasts, toast };
}
