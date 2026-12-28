import { effectScope, nextTick, onScopeDispose, ref, shallowRef, watch } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconSignal from '@/components/icons/IconSignal.vue';
import IconSquareCheck from '@/components/icons/IconSquareCheck.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardSprint } from '@/composables/useBoardSprint.js';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardSelectionMenu } from '@/composables/useBoardSelectionMenu.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useClipboard } from '@/composables/useClipboard.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFieldSaid } from '@/composables/useFieldSaid.js';
import { useLaneOrder } from '@/composables/useLaneOrder.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// One menu serves every card: the component that holds it registers its ref, and a card opens it for its ticket.
const registered = shallowRef(null);
const current = ref('');

// The two watchers that close the menu are shared by every caller, so they run once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/**
 * The one menu of a kanban card, opened by a right click, the Menu key, Shift+F10 or a long press on a card. A writer
 * gets Open, Move to (a submenu of the shown lanes), the top and bottom of the card's lane, Priority and Assign to
 * (submenus), Copy code, Copy link, Copy file path, and Archive and Delete permanently, which ask first, and Select or
 * Deselect after Open. On one of two or more selected cards a writer gets a menu titled with the count, Move to,
 * Priority, Assign to, Archive and Delete permanently, which act on the whole selection. A reader gets Open and the
 * three copies. A pick of the value a ticket already has sends no request. While a batch runs, Select, Deselect, Move
 * to and the selection's items are disabled. After a move the card has focus in its new place, or the lane's fold
 * button when that lane is collapsed; after an archive or a delete the next card in the lane has it, else the previous,
 * else the lane's fold button. The menu closes when its ticket is deleted or is in a lane the board hides, and when a
 * ticket opens in the drawer.
 *
 * @param {import('vue').Ref<{
 *   show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>,
 *   open: boolean,
 *   hide: () => void,
 * } | null> | null} [menu] - The ref of the `DropMenu`, given by the component that holds the menu so cards can open it.
 * @returns {{
 *   items: (code: string) => object[],
 *   pick: (key: string) => void,
 *   current: import('vue').Ref<string>,
 *   menuFor: (code: string) => { show: (el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void },
 *   isOpenFor: (code: string) => boolean,
 *   menuLabel: (code: string) => string,
 * }} The `DropMenu` items for a ticket (none for a code the board lacks), the handler for a picked key, the code the
 *   menu is for, the way a card opens the menu, whether the menu is open for a code, and the accessible name of
 *   the menu for a code.
 */
export const useTicketContextMenu = (menu = null) => {
  const { tickets, ordered, columns, isHidden } = useBoard();
  const { isOnBoard } = useBoardEpics();
  const { cardSelector, focusCard, focusToggle } = useBoardFocus();
  const { isInScope } = useBoardSprint();
  const { canWrite, meta } = useMeta();
  const { orderName } = useBoardSort();
  const { sortOf, collapsed } = useBoardView();
  const { sortName } = useLaneOrder();
  const { columnOf } = useEpicProgress();
  const { laneItems, priorityItems, assigneeItems, radio } = useFieldMenus();
  const { said } = useFieldSaid();
  const writes = useTicketWrites();
  const { confirmArchive, confirmDelete } = useTicketRemoval(writes);
  const { copy, copyTicketLink, copyPath } = useClipboard();
  const { open, code: routeCode } = useTicketRoute();
  const { isSelected, toggle } = useBoardSelection();
  const { isBusy } = useBoardBatchMoves();
  const selectionMenu = useBoardSelectionMenu();

  const cardOf = (code) => tickets.value.find((t) => t.code === code);

  // The codes of the cards the board lists in a lane, filters ignored: the epics it hides and the tickets outside the
  // active sprint are left out.
  const laneOf = (column) =>
    ordered.value.filter((t) => t.column === column && isOnBoard(t) && isInScope(t)).map((t) => t.code);

  // How many other tickets are in a lane, hidden epics included, which is the space a move's position is read in.
  const othersInLane = (code, column) => ordered.value.filter((t) => t.column === column && t.code !== code).length;

  /** The `DropMenu` items for a ticket, none for a code the board lacks. */
  const items = (code) => {
    const card = cardOf(code);
    if (!card) return [];
    if (selectionMenu.isBatch(code)) return selectionMenu.items();
    /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */
    const list = [{ key: 'open', label: 'Open', icon: IconExternalLink }];
    if (canWrite.value) {
      list.push({
        key: 'select',
        label: isSelected(code) ? 'Deselect' : 'Select',
        icon: IconSquareCheck,
        disabled: isBusy.value,
      });
      const lane = laneOf(card.column);
      const isSorted = sortOf(card.column) !== 'manual';
      const hint = `Sorted by ${sortName(card.column)}. Sort by ${orderName.value.toLowerCase()} to reorder.`;
      const first = lane[0] === code;
      const last = lane.at(-1) === code;
      const edgeHint = (at, text) => {
        if (isSorted) return hint;
        return at ? text : undefined;
      };
      list.push(
        {
          key: 'move-to',
          label: 'Move to',
          icon: IconColumns3,
          submenu: radio(laneItems(columns.value, card.column, columnOf(code))).map((it) => ({
            ...it,
            key: `lane:${it.key}`,
          })),
          submenuLabel: `Move ${code} to`,
          disabled: isBusy.value,
        },
        {
          key: 'top',
          label: 'Move to the top of its lane',
          icon: IconArrowUpDown,
          disabled: isSorted || first,
          hint: edgeHint(first, 'Already first'),
        },
        {
          key: 'bottom',
          label: 'Move to the bottom of its lane',
          icon: IconArrowUpDown,
          disabled: isSorted || last,
          hint: edgeHint(last, 'Already last'),
        },
        {
          key: 'priority',
          label: 'Priority',
          icon: IconSignal,
          submenu: radio(priorityItems(card.priority)).map((it) => ({ ...it, key: `priority:${it.key}` })),
          submenuLabel: `Priority of ${code}`,
        },
        {
          key: 'assignee',
          label: 'Assign to',
          icon: IconUser,
          submenu: radio(assigneeItems(meta.value?.team ?? [], card.assignee ?? '')).map((it) => ({
            ...it,
            key: `assignee:${it.key}`,
          })),
          submenuLabel: `Assign ${code} to`,
        },
      );
    }
    list.push(
      { separator: true },
      { key: 'copy-code', label: 'Copy code', icon: IconCopy },
      { key: 'copy-link', label: 'Copy link', icon: IconLink },
      { key: 'copy-path', label: 'Copy file path', icon: IconFileText },
    );
    if (canWrite.value) {
      list.push(
        { separator: true },
        { key: 'archive', label: 'Archive', icon: IconArchive },
        { key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true },
      );
    }
    return list;
  };

  /** Moves a card and focuses it where the move shows it, as soon as the board has drawn it there. */
  const moveTo = async (code, column, position) => {
    const focusMoved = () => (collapsed.has(column) ? focusToggle(column) : focusCard(code));
    const saving = writes.move(code, column, position);
    await focusMoved();
    await saving;
    // A refused move puts the card back, which draws it again and drops the focus; a control the user moved to keeps
    // it.
    if (document.activeElement === document.body) await focusMoved();
  };

  // The code of the card after the one named, else before it, in the same lane as drawn.
  const neighborOf = (code) => {
    const el = document.querySelector(cardSelector(code))?.closest('[data-code]');
    const near = el?.nextElementSibling?.hasAttribute('data-code') ? el.nextElementSibling : el?.previousElementSibling;
    return near?.hasAttribute('data-code') ? near.getAttribute('data-code') : null;
  };

  /** Asks to archive or delete a card, then moves focus to its neighbor, or back to the card when the user declines. */
  const removeCard = async (code, confirm) => {
    const neighbor = neighborOf(code);
    const toggle = document
      .querySelector(cardSelector(code))
      ?.closest('[data-kanban-column]')
      ?.querySelector('[data-column-toggle]');
    if (!(await confirm(code))) return focusCard(code);
    await nextTick();
    const target = /** @type {HTMLElement | null} */ (
      (neighbor && document.querySelector(cardSelector(neighbor))) || toggle
    );
    target?.focus({ preventScroll: true });
  };

  /** Sets one field of a ticket and says so. */
  const setField = (code, field, value) => writes.setFields(code, { [field]: value }, said(field, code, value));

  // The menu closes and returns focus to its opener right after this call, so a pick runs a tick later and the move
  // puts focus on the card in its new place after that.
  const pick = (key) => {
    const code = current.value;
    nextTick(() => {
      const card = cardOf(code);
      if (!card) return;
      const [kind, ...rest] = key.split(':');
      const value = rest.join(':');
      if (selectionMenu.pick(code, key)) return;
      if (key === 'open') open(code);
      else if (key === 'select') {
        if (!isBusy.value) toggle(code);
      } else if (key === 'copy-code') copy(code, `Copied ${code}`);
      else if (key === 'copy-link') copyTicketLink(code);
      else if (key === 'copy-path') copyPath(card.path);
      else if (key === 'archive') removeCard(code, confirmArchive);
      else if (key === 'delete') removeCard(code, confirmDelete);
      else if (key === 'top') moveTo(code, card.column, 0);
      else if (key === 'bottom') moveTo(code, card.column, othersInLane(code, card.column));
      else if (kind === 'lane' && value !== card.column) moveTo(code, value, null);
      else if (kind === 'priority' && value !== card.priority) setField(code, 'priority', value);
      else if (kind === 'assignee' && value !== (card.assignee ?? '')) setField(code, 'assignee', value);
    });
  };

  /** Registers the menu component's ref, and drops it when the registering scope stops. */
  const register = (ref) => {
    registered.value = ref;
    onScopeDispose(() => {
      if (registered.value === ref) registered.value = null;
    });
  };

  /** Opens the menu for a ticket under an element, returning focus to the opener when it closes. */
  const showFor = (code, el, opener = el, at = null) => {
    current.value = code;
    registered.value?.value?.show(el, opener, at);
  };

  const isOpenFor = (code) => current.value === code && registered.value?.value?.open === true;

  if (menu) register(menu);

  if (!scope) {
    scope = effectScope(true);
    scope.run(() => {
      // The menu closes when its ticket is deleted or is in a lane the board hides, and when a ticket opens in the
      // drawer.
      watch(
        () => {
          const card = cardOf(current.value);
          return !card || isHidden(card.column);
        },
        (gone) => {
          if (gone) registered.value?.value?.hide();
        },
      );
      watch(routeCode, () => registered.value?.value?.hide());
    });
  }

  /** The opener a card calls to show the menu for its own ticket. */
  const menuFor = (code) => ({ show: (el, opener, at) => showFor(code, el, opener, at) });

  /** The accessible name of the menu: the count for a menu on the selection, else the ticket's code. */
  const menuLabel = (code) => selectionMenu.menuLabel(code) ?? `Actions for ${code}`;

  return { items, pick, current, menuFor, isOpenFor, menuLabel };
};
