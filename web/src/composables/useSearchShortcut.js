import { onBeforeUnmount, onMounted } from 'vue';

// "/" jumps to the field unless the key is meant for something else. enabled turns the shortcut off for
// a field that does not want it.
export const useSearchShortcut = (input, enabled = () => true) => {
  const onKey = (e) => {
    if (!enabled()) return;
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target;
    if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
    e.preventDefault();
    input.value?.focus();
  };

  onMounted(() => document.addEventListener('keydown', onKey));
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
};
