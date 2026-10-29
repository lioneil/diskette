import { onBeforeUnmount, onMounted } from 'vue';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

const typing = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);

// The app-wide keys. Each opens or toggles a dialog or the sidebar through its composable, and the plain
// keys stay quiet while a dialog or the palette is open.
export function useShortcuts() {
  const { toggle: palette } = useCommandPalette();
  const { toggle: settings } = useSettingsModal();
  const { open: shortcuts } = useShortcutsModal();
  const { toggle: side, closeOnEscape: escape } = useSidebar();
  const { isAnyOpen } = useOverlay();
  const overlay = () => isAnyOpen.value;

  function onKey(e) {
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;

    if (mod && !e.altKey && !e.shiftKey && k.toLowerCase() === 'p') {
      e.preventDefault();
      palette('');
      return;
    }
    if (mod && e.shiftKey && !e.altKey && k.toLowerCase() === 'p') {
      e.preventDefault();
      palette('>');
      return;
    }
    // Ctrl+, is the settings key in browsers and editors alike.
    if (mod && !e.altKey && !e.shiftKey && k === ',') {
      e.preventDefault();
      settings();
      return;
    }
    if (k === 'Escape') {
      if (!overlay() && escape()) e.preventDefault();
      return;
    }
    if (overlay() || typing(e.target) || mod || e.altKey) return;
    if (k === '?') {
      e.preventDefault();
      shortcuts();
    } else if (k === '[') {
      e.preventDefault();
      side();
    }
  }

  onMounted(() => document.addEventListener('keydown', onKey));
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
}
