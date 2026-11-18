import { nextTick, ref, toValue } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconFunnel from '@/components/icons/IconFunnel.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
import { usePlanningEpicsSheetState } from '@/composables/usePlanningEpicsSheetState.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

/**
 * The menu of an epic in one Epics card, opened from the epic's actions button, a right click, the Menu key or
 * Shift+F10. Every viewer gets Open, Show only its tickets and Copy link. A writer also gets New ticket in this epic,
 * Archive, and Delete permanently, which is disabled while the epic has tickets. The side card and the sheet each hold
 * their own card, so each call keeps its own state.
 *
 * @param {object} options - The card's parts.
 * @param {import('vue').MaybeRefOrGetter<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, hide: () => void, open: boolean } | null>} options.menu - The
 *   `PlanningEpicMenu` of the card.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} options.root - The card's root element, where
 *   focus goes after an epic is removed.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.sheet - Whether the card is the body of the Epics sheet,
 *   which closes before an action that opens a dialog or a modal.
 * @param {(code: string) => void} options.onOpen - The card's handler that opens an epic in the drawer.
 * @returns {{
 *   items: (code: string) => import('@/composables/useDropMenu.js').MenuItem[],
 *   pick: (key: string) => void,
 *   current: import('vue').Ref<string>,
 *   showFor: (code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void,
 *   toggleFor: (code: string, el: HTMLElement) => void,
 *   isOpenFor: (code: string) => boolean,
 * }} The `DropMenu` items for an epic, the handler for a picked key, the code the menu is for, the ways to open the
 *   menu for an epic, and whether it is open for one.
 */
export const usePlanningEpicMenu = ({ menu, root, sheet, onOpen }) => {
  const { canWrite } = useMeta();
  const { progressOf } = useEpicProgress();
  const { filters } = usePlanningView();
  const { open: openNewTicket } = useNewTicketModal();
  const { copyTicketLink } = useClipboard();
  const { confirmArchive, confirmDelete } = useTicketRemoval(useTicketWrites());
  const { closeSheet } = usePlanningEpicsSheetState();
  const current = ref('');

  const items = (code) => {
    /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */
    const list = [
      { key: 'open', label: 'Open', icon: IconExternalLink },
      { key: 'only', label: 'Show only its tickets', icon: IconFunnel },
    ];
    if (canWrite.value) list.push({ key: 'new-ticket', label: 'New ticket in this epic', icon: IconPlus });
    list.push({ separator: true }, { key: 'copy-link', label: 'Copy link', icon: IconLink });
    if (canWrite.value) {
      const hasTickets = progressOf(code).total > 0;
      list.push(
        { separator: true },
        { key: 'archive', label: 'Archive', icon: IconArchive },
        {
          key: 'delete',
          label: 'Delete permanently',
          icon: IconTrash2,
          danger: true,
          ...(hasTickets && { disabled: true, hint: 'Move its tickets to another epic first' }),
        },
      );
    }
    return list;
  };

  const closeFirst = async () => {
    if (toValue(sheet)) await closeSheet({ restoreFocus: true });
  };

  const epicButton = (code) => toValue(root)?.querySelector(`[data-epic="${code}"]`);

  // Asks, and once the epic is gone puts focus on the next epic, else the previous one, else New epic. In the sheet the
  // sheet closes first and focus stays on the Epics button.
  const removeEpic = async (code, confirm) => {
    if (toValue(sheet)) {
      await closeSheet({ restoreFocus: true });
      await confirm(code);
      return;
    }
    const button = epicButton(code);
    const list = button?.closest('[data-epic-list]');
    const codes = list ? [...list.querySelectorAll('[data-epic]')].map((b) => b.getAttribute('data-epic')) : [];
    const at = codes.indexOf(code);
    const next = codes[at + 1];
    const previous = codes[at - 1];
    if (!(await confirm(code))) return;
    await nextTick();
    const target = [next, previous].map((c) => c && epicButton(c)).find(Boolean);
    /** @type {HTMLElement | null | undefined} */ (target ?? toValue(root)?.querySelector('[data-epics-new]'))?.focus();
  };

  // The menu closes and returns focus to its opener right after this call, so a pick runs a tick later.
  const pick = (key) => {
    const code = current.value;
    nextTick(async () => {
      if (key === 'open') onOpen(code);
      else if (key === 'copy-link') copyTicketLink(code);
      else if (key === 'only') {
        await closeFirst();
        filters.epic = [code];
      } else if (key === 'new-ticket') {
        await closeFirst();
        openNewTicket('', { parent: code });
      } else if (key === 'archive') await removeEpic(code, confirmArchive);
      else if (key === 'delete') await removeEpic(code, confirmDelete);
    });
  };

  const showFor = (code, el, opener = el, at = null) => {
    current.value = code;
    toValue(menu)?.show(el, opener, at);
  };

  const isOpenFor = (code) => current.value === code && toValue(menu)?.open === true;

  const toggleFor = (code, el) => {
    if (isOpenFor(code)) toValue(menu)?.hide();
    else showFor(code, el);
  };

  return { items, pick, current, showFor, toggleFor, isOpenFor };
};
