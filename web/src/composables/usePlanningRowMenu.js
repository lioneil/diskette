import { nextTick, onScopeDispose, ref, shallowRef } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconArrowDownToLine from '@/components/icons/IconArrowDownToLine.vue';
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconArrowUpToLine from '@/components/icons/IconArrowUpToLine.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useClipboard } from '@/composables/useClipboard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningTargets } from '@/composables/usePlanningTargets.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// One menu serves every row: the component that holds it registers its ref, and a row opens it for its ticket.
const registered = shallowRef(null);
const current = ref('');

/**
 * The one menu of a Planning row, opened from a row's ⋯ button, a right click, the Menu key or Shift+F10. A writer
 * gets Open, Move to sprint (a submenu of the groups), moves to the top and bottom of the ticket's group, Copy
 * link, and Archive and Delete permanently, which ask first. A reader, and any row of a closed sprint, gets Open and
 * Copy link. On one of two or more selected rows a writer gets a menu titled with the count that moves the whole
 * selection: Move to sprint, Move to the top and Move to the bottom.
 *
 * @param {import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, open: boolean } | null> | null} [menu] - The ref of the `DropMenu`, given by
 *   the component that holds the menu so rows can open it.
 * @returns {{
 *   items: (code: string) => object[],
 *   pick: (key: string) => void,
 *   current: import('vue').Ref<string>,
 *   register: (menu: import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, open: boolean } | null>) => void,
 *   showFor: (code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void,
 *   toggleFor: (code: string, el: HTMLElement) => void,
 *   menuFor: (code: string) => { show: (el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void },
 *   isOpenFor: (code: string) => boolean,
 * }} The `DropMenu` items for a ticket (those of the selection when the ticket is one of several selected), the
 *   handler for a picked key (which sends a move to the batch under the same condition), the code the menu is for, the
 *   registration of the menu component, and the ways a row opens the menu and asks whether it is open for it.
 */
export const usePlanningRowMenu = (menu = null) => {
  const { tickets } = useBoard();
  const { canWrite } = useMeta();
  const { groupOf, groupsInOrder } = usePlanningGroups();
  const { canReorder, sortName } = usePlanningView();
  const { viewRowsFor, partOf } = usePlanningFilter();
  const { moveToGroup, toEdge, removeRow } = usePlanningRowMoves();
  const { targets } = usePlanningTargets();
  const { count, isSelected } = usePlanningSelection();
  const { moveTo, toEdge: batchToEdge } = usePlanningBatchMoves();
  const { confirmArchive, confirmDelete } = useTicketRemoval(useTicketWrites());
  const { copyTicketLink } = useClipboard();
  const { open } = useTicketRoute();

  // Whether the menu acts on the whole selection: a writer opened it on one of two or more selected rows.
  const isBatch = (code) => canWrite.value && isSelected(code) && count.value >= 2;

  const batchItems = () => {
    const sorted = !canReorder.value;
    const hint = sorted ? `Sorted by ${sortName.value}. Sort by planning order to reorder.` : undefined;
    return [
      { heading: true, label: `${count.value} tickets` },
      {
        key: 'move-to',
        label: 'Move to sprint',
        icon: IconTimer,
        submenu: targets(),
        submenuLabel: `Move ${count.value} tickets to`,
      },
      { key: 'top', label: 'Move to the top', icon: IconArrowUpToLine, disabled: sorted, hint },
      { key: 'bottom', label: 'Move to the bottom', icon: IconArrowDownToLine, disabled: sorted, hint },
    ];
  };

  const items = (code) => {
    if (isBatch(code)) return batchItems();
    const card = tickets.value.find((t) => t.code === code);
    /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */
    const list = [{ key: 'open', label: 'Open', icon: IconExternalLink }];
    const from = card && groupOf(code);
    if (card && canWrite.value && from.state !== 'closed') {
      const sorted = !canReorder.value;
      const hint = `Sorted by ${sortName.value}. Sort by planning order to reorder.`;
      const { rows: part } = partOf(code, from, viewRowsFor(from));
      const first = part[0]?.code === code;
      const last = part.at(-1)?.code === code;
      const edgeHint = (at, said) => {
        if (sorted) return hint;
        return at ? said : undefined;
      };
      list.push(
        {
          key: 'move-to',
          label: 'Move to sprint',
          icon: IconTimer,
          submenu: targets(from),
          submenuLabel: `Move ${code} to`,
        },
        {
          key: 'top',
          label: 'Move to the top of its group',
          icon: IconArrowUpDown,
          disabled: sorted || first,
          hint: edgeHint(first, 'Already first'),
        },
        {
          key: 'bottom',
          label: 'Move to the bottom of its group',
          icon: IconArrowUpDown,
          disabled: sorted || last,
          hint: edgeHint(last, 'Already last'),
        },
        { separator: true },
      );
    }
    list.push({ key: 'copy-link', label: 'Copy link', icon: IconLink });
    if (card && canWrite.value && from.state !== 'closed') {
      list.push(
        { separator: true },
        { key: 'archive', label: 'Archive', icon: IconArchive },
        { key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true },
      );
    }
    return list;
  };

  // The menu closes and returns focus to its opener right after this call, so a pick runs a tick later and the move
  // puts focus on the row in its new place after that.
  const pick = (key) => {
    const code = current.value;
    nextTick(() => {
      if (isBatch(code) && (key === 'top' || key === 'bottom')) batchToEdge(key);
      else if (isBatch(code) && key.startsWith('to:')) {
        const group = groupsInOrder().find((g) => g.code === key.slice(3));
        if (group) moveTo(group);
      } else if (key === 'open') open(code);
      else if (key === 'copy-link') copyTicketLink(code);
      else if (key === 'top' || key === 'bottom') toEdge(code, key);
      else if (key === 'archive') removeRow(code, () => confirmArchive(code));
      else if (key === 'delete') removeRow(code, () => confirmDelete(code));
      else if (key.startsWith('to:')) {
        const group = groupsInOrder().find((g) => g.code === key.slice(3));
        if (group) moveToGroup(code, group, null, { animate: true });
      }
    });
  };

  const register = (menu) => {
    registered.value = menu;
    onScopeDispose(() => {
      if (registered.value === menu) registered.value = null;
    });
  };

  const showFor = (code, el, opener = el, at = null) => {
    current.value = code;
    registered.value?.value?.show(el, opener, at);
  };

  const isOpenFor = (code) => current.value === code && registered.value?.value?.open === true;

  const toggleFor = (code, el) => {
    if (isOpenFor(code)) registered.value.value.hide();
    else showFor(code, el);
  };

  if (menu) register(menu);

  const menuFor = (code) => ({ show: (el, opener, at) => showFor(code, el, opener, at) });

  return { items, pick, current, register, showFor, toggleFor, menuFor, isOpenFor };
};
