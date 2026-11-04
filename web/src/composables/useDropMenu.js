import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import IconChevronLeft from '@/components/icons/IconChevronLeft.vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useStepSelect } from '@/composables/useStepSelect.js';

// The open state, position and keyboard handling of a menu that opens under its trigger. panel is the
// menu's element once it is open. onPick is called with the key of the item chosen. show(el, opener) opens it
// under el and returns focus to opener when it closes, for a menu opened from somewhere other than its trigger.
// show(el, opener, at) opens it at the point at when given.
// A menu of radio choices also works like a native select while it is closed and focused: triggerKeydown, on the
// trigger, steps the choice with the arrows, Home and End by calling onStep with the new key, and opens with Alt+Down.
// A screen reader hears the new choice named after props.name. At phone width the menu rises as a bottom sheet over a
// scrim (isPhone), anchored to the window, so it is not placed on its trigger.
// An item with a submenu opens a second panel (subPanel, the second panel's element) beside the menu, its top level with
// the item, on the right of the menu or on the left when the window has no room (subPos, with its side). On a phone the
// sheet shows the submenu's items under a back row in place of the menu's (view). At desktop width, pointing at an item
// with a submenu opens it after 100 ms with focus staying on that item, and pointing at another item closes it after 200 ms
// unless the pointer reaches the submenu panel first (hoverItem and hoverSub).
const OPEN_DELAY = 100;
const CLOSE_DELAY = 200;

export const useDropMenu = (props, onPick, panel, onStep, subPanel = ref(null)) => {
  const { stepTarget } = useStepSelect();
  const { announce } = useAnnounce();
  const isOpen = ref(false);
  const pos = ref({ top: 0, left: 0, maxHeight: 0 });
  const isPhone = useMediaQuery('(max-width: 760px)');
  // Whether any row has a glyph for the leading slot. A menu with none drops the slot, so its labels start at the edge.
  const hasGlyph = computed(() =>
    props.items.some((it) => it.handle || it.nobody || it.glyph || it.type || it.prio || it.dot || it.icon),
  );
  // The index of the item whose submenu is open, or -1.
  const sub = ref(-1);
  const subPos = ref({ top: 0, left: 0, side: 'right' });
  // What the main panel lists: the items, or on a phone with a submenu open, a back row and the submenu's items.
  const view = computed(() => {
    const parent = props.items[sub.value];
    if (!isPhone.value || !parent?.submenu) return props.items;
    return [
      { key: 'back', label: parent.label, icon: IconChevronLeft, role: 'menuitem', back: true },
      { separator: true },
      ...parent.submenu,
    ];
  });
  let anchor = null;
  let opener = null;
  // The pending hover timer, which opens or closes a submenu.
  let hoverTimer = null;

  const clearHover = () => {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  };

  const rows = () => {
    return [...(panel.value?.querySelectorAll('.mi') ?? [])];
  };

  const subRows = () => {
    return [...(subPanel.value?.querySelectorAll('.mi') ?? [])];
  };

  const focusRow = (i, list = rows()) => {
    if (list.length) list[(i + list.length) % list.length].focus();
  };

  // The place in rows() of the item at index i of the main panel's list, which also has separators.
  const rowIndex = (i) => view.value.slice(0, i).filter((it) => !it.separator).length;
  // The item the row at index i of the focused panel stands for.
  const itemOf = (i) => view.value.filter((it) => !it.separator)[i];

  /**
   * Places the open panel on its trigger.
   *
   * @param {DOMRect} r - The trigger's box.
   */
  const place = (r) => {
    const width = panel.value?.offsetWidth ?? 0;
    const height = panel.value?.offsetHeight ?? 0;
    // Below the trigger by default; above it when the menu does not fit below and there is more room above. Either
    // way it is capped at the room on its side and scrolls past that.
    const below = window.innerHeight - r.bottom - 16;
    const above = r.top - 16;
    const up = height > below && above > below;
    const room = up ? above : below;
    pos.value = {
      top: up ? r.top - 4 - Math.min(height, room) : r.bottom + 4,
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      maxHeight: room,
    };
  };

  // Puts the second panel beside the menu, level with its parent item.
  const placeSub = (i) => {
    const parent = rows()[rowIndex(i)];
    if (!panel.value || !subPanel.value || !parent) return;
    const box = panel.value.getBoundingClientRect();
    const width = subPanel.value.offsetWidth;
    const height = subPanel.value.offsetHeight;
    const fits = box.right + 4 + width <= window.innerWidth - 8;
    subPos.value = {
      top: Math.max(8, Math.min(parent.getBoundingClientRect().top - 6, window.innerHeight - height - 8)),
      left: fits ? box.right + 4 : Math.max(8, box.left - width - 4),
      side: fits ? 'right' : 'left',
    };
  };

  /**
   * Closes the submenu.
   *
   * @param {boolean} focusParent - Whether focus goes back to the item that opened it.
   */
  const closeSub = async (focusParent) => {
    clearHover();
    const parent = sub.value;
    sub.value = -1;
    if (!focusParent || parent < 0) return;
    await nextTick();
    focusRow(rowIndex(parent));
  };

  const close = (restore) => {
    clearHover();
    if (!isOpen.value) return;
    isOpen.value = false;
    sub.value = -1;
    unlisten();
    if (restore) opener?.focus();
  };

  const outside = (e) => {
    const inside = (el) => el?.contains(e.target);
    if (!inside(panel.value) && !inside(subPanel.value) && !inside(anchor) && !inside(opener)) close(false);
  };

  // Escape closes the menu wherever the focus is, a click on the panel's padding leaves it on the page. The window's
  // capture phase runs before every other Escape handler, so the drawer or dialog behind the menu stays open.
  const escape = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    // The first press closes an open submenu, the next one the menu.
    if (sub.value >= 0) closeSub(true);
    else close(true);
  };

  // The panel is positioned once under its button, so a resize or a scroll anywhere would strand it.
  // Scrolling inside the panel itself (a long list) keeps it open, and so does anything on a phone, whose sheet is
  // anchored to the window.
  const dismiss = (e) => {
    if (isPhone.value) return;
    if (e.type === 'scroll' && (panel.value?.contains(e.target) || subPanel.value?.contains(e.target))) return;
    close(true);
  };

  const unlisten = () => {
    document.removeEventListener('mousedown', outside);
    window.removeEventListener('keydown', escape, true);
    window.removeEventListener('resize', dismiss);
    window.removeEventListener('scroll', dismiss, true);
  };

  // at is a point { x, y } to open the menu at, as a context menu opens at the pointer.
  const show = async (el, from = el, at = null) => {
    anchor = el;
    opener = from;
    const r = at ? { top: at.y, bottom: at.y, left: at.x, right: at.x } : el.getBoundingClientRect();
    // The panel renders first as tall as the window allows, so its own height can be measured before it is placed.
    pos.value = { top: r.bottom + 4, left: r.left, maxHeight: window.innerHeight - 16 };
    isOpen.value = true;
    document.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    await nextTick();
    if (!isPhone.value) place(r);
    const checked = rows().findIndex((row) => row.getAttribute('aria-checked') === 'true');
    focusRow(props.role === 'menuitemradio' && checked >= 0 ? checked : 0);
  };

  /**
   * Opens the submenu of the item at index i, and puts focus on its ticked row or its first.
   *
   * @param {number} i - The item's index in the menu's items.
   * @param {boolean} [focusInto] - Whether focus moves into the submenu, which a hover leaves out; true when omitted.
   */
  const openSub = async (i, focusInto = true) => {
    const parent = props.items[i];
    if (!parent?.submenu || parent.disabled) return;
    const at = rows()[rowIndex(i)]?.getBoundingClientRect();
    const box = panel.value?.getBoundingClientRect();
    if (box && at) subPos.value = { top: at.top - 6, left: box.right + 4, side: 'right' };
    sub.value = i;
    await nextTick();
    if (!isPhone.value) placeSub(i);
    if (!focusInto) return;
    const list = isPhone.value ? rows().slice(1) : subRows();
    const checked = list.findIndex((row) => row.getAttribute('aria-checked') === 'true');
    focusRow(Math.max(checked, 0), list);
  };

  /**
   * The pointer is on the item at index i of the main panel: focus follows it, and its submenu opens after a short wait
   * while an open submenu of another item closes after a longer one. A phone has no hover.
   *
   * @param {number} i - The item's index in the panel's list.
   */
  const hoverItem = (i) => {
    if (isPhone.value) return;
    const it = view.value[i];
    if (!it || it.separator) return;
    clearHover();
    rows()[rowIndex(i)]?.focus();
    if (it.submenu && !it.disabled) {
      if (sub.value !== i) hoverTimer = setTimeout(() => openSub(i, false), OPEN_DELAY);
    } else if (sub.value >= 0) {
      hoverTimer = setTimeout(() => closeSub(false), CLOSE_DELAY);
    }
  };

  // The pointer reached the submenu panel, which keeps it open.
  const hoverSub = () => {
    clearHover();
  };

  const toggle = (e) => {
    if (isOpen.value) close(true);
    else show(e.currentTarget);
  };

  const pick = (i) => {
    const it = view.value[i];
    if (!it || it.separator || it.disabled) return;
    if (it.back) {
      closeSub(true);
      return;
    }
    if (it.submenu) {
      openSub(i);
      return;
    }
    const sheet = isPhone.value && sub.value >= 0;
    onPick(it.key);
    if (props.keepOpen && !sheet) nextTick(() => focusRow(rowIndex(i)));
    else close(true);
  };

  // Picks the child at index i of the open submenu, which closes both panels.
  const pickSub = (i) => {
    const child = props.items[sub.value]?.submenu?.[i];
    if (!child || child.separator || child.disabled) return;
    onPick(child.key);
    close(true);
  };

  const keydown = (e) => {
    const inSub = !!subPanel.value?.contains(document.activeElement);
    const list = inSub ? subRows() : rows();
    const i = list.indexOf(document.activeElement);
    const item = inSub ? null : itemOf(i);
    if (e.key === 'ArrowDown') focusRow(i + 1, list);
    else if (e.key === 'ArrowUp') focusRow(i < 0 ? list.length - 1 : i - 1, list);
    else if (e.key === 'Home') focusRow(0, list);
    else if (e.key === 'End') focusRow(list.length - 1, list);
    else if (e.key === 'Tab') close(true);
    else if (e.key === 'ArrowLeft' && (inSub || (isPhone.value && sub.value >= 0))) closeSub(true);
    else if (item?.submenu && ['ArrowRight', 'Enter', ' '].includes(e.key)) openSub(props.items.indexOf(item));
    else if (item?.back && ['Enter', ' '].includes(e.key)) closeSub(true);
    else return;
    if (e.key !== 'Tab') e.preventDefault();
  };

  const triggerKeydown = (e) => {
    if (props.role !== 'menuitemradio' || isOpen.value || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.altKey) {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      show(e.currentTarget);
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    if (!onStep) return;
    e.preventDefault();
    const to = stepTarget(props.items, e.key);
    if (!to) return;
    onStep(to.key);
    if (props.name) announce(`${props.name} ${to.label}`);
  };

  onBeforeUnmount(() => {
    clearHover();
    unlisten();
  });

  return {
    isOpen,
    pos,
    show,
    hide: () => close(false),
    toggle,
    pick,
    pickSub,
    keydown,
    triggerKeydown,
    hasGlyph,
    isPhone,
    view,
    sub,
    subPos,
    openSub,
    closeSub,
    hoverItem,
    hoverSub,
  };
};
