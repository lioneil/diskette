import { onBeforeUnmount, onMounted } from 'vue';

/**
 * Focuses a field when "/" is pressed, unless the key is meant for something else.
 *
 * @param {import('vue').Ref<{ focus: () => void } | null>} input - The field to focus.
 * @param {() => boolean} [enabled] - Returns whether the shortcut is on, so a field that does not want it can turn it
 *   off; always on when omitted.
 */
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
