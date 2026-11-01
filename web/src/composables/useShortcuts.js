import { onBeforeUnmount, onMounted } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicket } from '@/composables/useNewTicket.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

// The app-wide keys, looked up in the shared shortcut table. Each opens or toggles a dialog or the sidebar through its
// composable. The chords work everywhere; the plain keys stay quiet while a dialog or the palette is open or a field
// takes the typing.
export function useShortcuts() {
  const { toggle: palette } = useCommandPalette();
  const { toggle: settings } = useSettingsModal();
  const { open: shortcuts } = useShortcutsModal();
  const { toggle: side, closeOnEscape: escape } = useSidebar();
  const { isAnyOpen } = useOverlay();
  const overlay = () => isAnyOpen.value;
  const { columns, tickets } = useBoard();
  const { canWrite } = useMeta();
  const { open: newTicket } = useNewTicket();
  const { findRow, isTyping } = useShortcutTable();

  // The lane of the card holding focus, else the first shown lane; nothing when no lane is shown.
  function newTicketLane() {
    const code = document.activeElement?.closest('[data-code]')?.dataset.code;
    const card = tickets.value.find((t) => t.code === code);
    return card?.column ?? columns.value.find((c) => !c.hidden)?.name;
  }

  // What each action of the table does. newTicket returns false when no lane is shown, so the key is left alone.
  const actions = {
    search: () => palette(''),
    command: () => palette('>'),
    settings: () => settings(),
    shortcuts: () => shortcuts(),
    sidebar: () => side(),
    newTicket: () => {
      const lane = newTicketLane();
      if (!lane) return false;
      newTicket(lane);
    },
  };

  function onKey(e) {
    if (e.key === 'Escape') {
      if (!overlay() && escape()) e.preventDefault();
      return;
    }
    const row = findRow('board', e);
    if (!row?.action || (row.write && !canWrite.value)) return;
    if (!row.mod && (overlay() || isTyping(e.target) || e.altKey)) return;
    if (actions[row.action]() === false) return;
    e.preventDefault();
  }

  onMounted(() => document.addEventListener('keydown', onKey));
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
}
