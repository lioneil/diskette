import { nextTick, onScopeDispose, ref, shallowRef, watch } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconSignal from '@/components/icons/IconSignal.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useClipboard } from '@/composables/useClipboard.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFieldSaid } from '@/composables/useFieldSaid.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// One menu serves every card: the component that holds it registers its ref, and a card opens it for its ticket.
const registered = shallowRef(null);
const current = ref('');

const radio = (items) => items.map((it) => ({ ...it, role: 'menuitemradio' }));
const cardSelector = (code) => `[data-card="${CSS.escape(code)}"]`;

/**
 * The one menu of a kanban card, opened by a right click, the Menu key or Shift+F10 on a card. A writer gets Open, Move
 * to (a submenu of the shown lanes), the top and bottom of the card's lane, Priority and Assign to (submenus), Copy
 * link, Copy file path, and Archive and Delete permanently, which ask first. A reader gets Open and the two copies. A
 * pick of the value a ticket already has sends no request. After a move the card has focus in its new place; after an
 * archive or a delete the next card in the lane has it, else the previous, else the lane's fold button.
 *
 * @param {import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, open: boolean, hide: () => void } | null> | null} [menu] - The ref of the `DropMenu`, given by
 *   the component that holds the menu so cards can open it.
 * @returns {{
 *   items: (code: string) => object[],
 *   pick: (key: string) => void,
 *   current: import('vue').Ref<string>,
 *   register: (menu: import('vue').Ref<{ show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>, open: boolean, hide: () => void } | null>) => void,
 *   showFor: (code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void,
 *   menuFor: (code: string) => { show: (el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void },
 * }} The `DropMenu` items for a ticket (none for a code the board lacks), the handler for a picked key, the code the
 *   menu is for, the registration of the menu component, and the ways a card opens the menu.
 */
export const useTicketContextMenu = (menu = null) => {
  const { tickets, ordered, columns, isHidden } = useBoard();
  const { isOnBoard } = useBoardEpics();
  const { canWrite, meta } = useMeta();
  const { sortLabel } = useBoardSort();
  const { sort } = useBoardView();
  const { columnOf } = useEpicProgress();
  const { laneItems, priorityItems, assigneeItems } = useFieldMenus();
  const { said } = useFieldSaid();
  const writes = useTicketWrites();
  const { confirmArchive, confirmDelete } = useTicketRemoval(writes);
  const { copyTicketLink, copyPath } = useClipboard();
  const { open, code: routeCode } = useTicketRoute();

  const cardOf = (code) => tickets.value.find((t) => t.code === code);

  // The codes of the cards the board lists in a lane, filters ignored.
  const laneOf = (column) => ordered.value.filter((t) => t.column === column && isOnBoard(t)).map((t) => t.code);

  const items = (code) => {
    const card = cardOf(code);
    if (!card) return [];
    /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */
    const list = [{ key: 'open', label: 'Open', icon: IconExternalLink }];
    if (canWrite.value) {
      const lane = laneOf(card.column);
      const sorted = sort.field !== 'manual';
      const hint = `Sorted by ${sortLabel.value}. Sort by planning order to reorder.`;
      const first = lane[0] === code;
      const last = lane.at(-1) === code;
      const edgeHint = (at, text) => {
        if (sorted) return hint;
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
        },
        {
          key: 'top',
          label: 'Move to the top of its lane',
          icon: IconArrowUpDown,
          disabled: sorted || first,
          hint: edgeHint(first, 'Already first'),
        },
        {
          key: 'bottom',
          label: 'Move to the bottom of its lane',
          icon: IconArrowUpDown,
          disabled: sorted || last,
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
      { key: 'copy-link', label: 'Copy link', icon: IconLink },
      { key: 'copy-path', label: 'Copy file path', icon: IconCopy },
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

  // Focuses the card where it now is once the board has drawn it there.
  const focusCard = async (code) => {
    await nextTick();
    /** @type {HTMLElement | null} */
    const el = document.querySelector(cardSelector(code));
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest' });
  };

  const moveTo = async (code, column, position) => {
    const saved = await writes.move(code, column, position);
    await focusCard(code);
    // A refused move puts the card back, which draws it again and drops the focus.
    if (saved === null) await focusCard(code);
  };

  // The code of the card after the one named, else before it, in the same lane as drawn.
  const neighborOf = (code) => {
    const el = document.querySelector(cardSelector(code))?.closest('[data-code]');
    const near = el?.nextElementSibling?.hasAttribute('data-code') ? el.nextElementSibling : el?.previousElementSibling;
    return near?.hasAttribute('data-code') ? near.getAttribute('data-code') : null;
  };

  const removeCard = async (code, confirm) => {
    const neighbor = neighborOf(code);
    const toggle = document
      .querySelector(cardSelector(code))
      ?.closest('[data-kanban-column]')
      ?.querySelector('[data-column-toggle]');
    if (!(await confirm(code))) return focusCard(code);
    await nextTick();
    /** @type {HTMLElement | null} */
    const target = /** @type {HTMLElement | null} */ (
      (neighbor && document.querySelector(cardSelector(neighbor))) || toggle
    );
    target?.focus({ preventScroll: true });
  };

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
      if (key === 'open') open(code);
      else if (key === 'copy-link') copyTicketLink(code);
      else if (key === 'copy-path') copyPath(card.path);
      else if (key === 'archive') removeCard(code, confirmArchive);
      else if (key === 'delete') removeCard(code, confirmDelete);
      else if (key === 'top') moveTo(code, card.column, 0);
      else if (key === 'bottom') moveTo(code, card.column, laneOf(card.column).filter((c) => c !== code).length);
      else if (kind === 'lane' && value !== card.column) moveTo(code, value, null);
      else if (kind === 'priority' && value !== card.priority) setField(code, 'priority', value);
      else if (kind === 'assignee' && value !== (card.assignee ?? '')) setField(code, 'assignee', value);
    });
  };

  const register = (ref) => {
    registered.value = ref;
    onScopeDispose(() => {
      if (registered.value === ref) registered.value = null;
    });
  };

  const showFor = (code, el, opener = el, at = null) => {
    current.value = code;
    registered.value?.value?.show(el, opener, at);
  };

  if (menu) {
    register(menu);
    // The menu closes when its ticket is deleted or sits in a lane the board hides, and when a ticket opens in the drawer.
    watch(
      () => {
        const card = cardOf(current.value);
        return !card || isHidden(card.column);
      },
      (gone) => {
        if (gone) menu.value?.hide();
      },
    );
    watch(routeCode, () => menu.value?.hide());
  }

  const menuFor = (code) => ({ show: (el, opener, at) => showFor(code, el, opener, at) });

  return { items, pick, current, register, showFor, menuFor };
};
