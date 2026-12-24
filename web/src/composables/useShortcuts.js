import { onMounted, onScopeDispose } from 'vue';
import { useRouter } from 'vue-router';
import { useBoard } from '@/composables/useBoard.js';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useKeySequence } from '@/composables/useKeySequence.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
import { useEpicsSearch } from '@/composables/useEpicsSearch.js';
import { useEpicsSheetState } from '@/composables/useEpicsSheetState.js';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';

/**
 * Runs the app-wide keys, looked up in the shared shortcut table. Each opens or toggles a dialog or the sidebar through
 * its composable, or goes to a page. The chords work everywhere; the plain keys stay quiet while a dialog or the
 * palette is open or a field takes the typing. G then P, G then B, G then T and G then W go to the Planning page, the
 * board, the Tickets page and the wiki from anywhere, and N plans a sprint, Shift+N opens New epic and Shift+F
 * searches the epics on the Planning page; those seven also stay quiet while a menu is open. While the project uses no
 * sprints, the Planning page's keys and G then P do nothing, and the P after G is prevented so no other listener acts
 * on it. Every key stays quiet while the Epics sheet or the wiki's Pages sheet is open, except its own Escape.
 */
export const useShortcuts = () => {
  const router = useRouter();
  const { toggle: palette } = useCommandPalette();
  const { toggle: settings } = useSettingsModal();
  const { open: shortcuts } = useShortcutsModal();
  const { toggle: side, closeOnEscape: escape } = useSidebar();
  const { isAnyOpen } = useOverlay();
  const overlay = () => isAnyOpen.value;
  const { columns, tickets } = useBoard();
  const { canWrite } = useMeta();
  const { view } = useCurrentView();
  const { open: newTicket } = useNewTicketModal();
  const { open: planSprint } = useSprintDialog();
  const { isUsingSprints } = useSprintsSetting();
  const { newEpic } = usePlanningNewTicket();
  const { request: searchEpicsRequest } = useEpicsSearch();
  const { sheetOpen } = useEpicsSheetState();
  const { sheetOpen: pagesOpen } = useWikiPagesSheetState();
  const { findRow, findSequence, startsSequence, isTyping } = useShortcutTable();
  const sequence = useKeySequence();

  // The lane of the card holding focus, else the first shown lane; nothing when no lane is shown.
  const newTicketLane = () => {
    const code = /** @type {HTMLElement | null} */ (document.activeElement?.closest('[data-code]'))?.dataset.code;
    const card = tickets.value.find((t) => t.code === code);
    return card?.column ?? columns.value.find((c) => !c.hidden)?.name;
  };

  // What each action of the table does. newTicket and planSprint return false when they cannot run, so the key is left
  // alone.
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
    planning: () => router.push('/planning'),
    tickets: () => router.push('/tickets'),
    board: () => router.push('/board'),
    wiki: () => router.push('/wiki'),
    planSprint: () => {
      if (view.value !== 'planning') return false;
      planSprint();
    },
    newEpic: () => {
      if (view.value !== 'planning') return false;
      newEpic();
    },
    searchEpics: () => {
      if (view.value !== 'planning' || !searchEpicsRequest()) return false;
    },
  };

  // A key that runs with no modifier held, nothing being typed, and no dialog, menu or the palette open.
  const free = (e) =>
    !(
      overlay() ||
      isTyping(e.target) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      document.querySelector('[data-popover]')
    );

  const onKey = (e) => {
    // The Epics and Pages sheets are modal surfaces, so every key but their own Escape is left alone while one is open.
    if (sheetOpen.value || pagesOpen.value) return;
    if (e.key === 'Escape') {
      if (!overlay() && escape()) e.preventDefault();
      return;
    }
    if (sequence.take() && free(e)) {
      const go = findSequence(e);
      if (go?.sprint && !isUsingSprints.value) {
        // The second key does nothing at all, so a listener such as the drawer's cannot act on it.
        e.preventDefault();
        return;
      }
      if (go && actions[go.action]() !== false) {
        e.preventDefault();
        return;
      }
    }
    if (startsSequence(e) && free(e)) {
      sequence.start();
      return;
    }
    const plan = isUsingSprints.value ? findRow('planning', e) : undefined;
    if (plan && !(plan.write && !canWrite.value) && free(e)) {
      if (actions[plan.action]() !== false) e.preventDefault();
      return;
    }
    const row = findRow('board', e);
    if (!row?.action || (row.write && !canWrite.value)) return;
    if (!row.mod && (overlay() || isTyping(e.target) || e.altKey || document.querySelector('[data-popover]'))) return;
    if (actions[row.action]() === false) return;
    e.preventDefault();
  };

  onMounted(() => document.addEventListener('keydown', onKey));
  onScopeDispose(() => document.removeEventListener('keydown', onKey));
};
