import { computed, nextTick, onScopeDispose, reactive, ref, toRef, watch } from 'vue';
import IconChevronLeft from '@/components/icons/IconChevronLeft.vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useItems } from '@/composables/useItems.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useStepSelect } from '@/composables/useStepSelect.js';

const OPEN_DELAY = 100;
const CLOSE_DELAY = 200;
// How long typing in the search field pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;

/** Whether an item has a glyph for the leading slot. */
const hasLead = (it) => !!(it.handle || it.nobody || it.glyph || it.type || it.prio || it.dot || it.icon);

/**
 * One item of a menu. A separator has no other member; a back row and the items of a submenu are made by the menu
 * itself.
 *
 * @typedef {object} MenuItem
 * @property {string} [key] - The key `onPick` is called with.
 * @property {string} [label] - The item's text.
 * @property {import('vue').Component} [icon] - The item's icon.
 * @property {string} [role] - The item's ARIA role.
 * @property {boolean} [separator] - Whether the item is a separator line.
 * @property {boolean} [heading] - Whether the item is a heading row, its label with an optional detail, that the arrows and a pick skip.
 * @property {string} [detail] - Dimmer text after a heading row's label.
 * @property {number} [indent] - How many steps, 1 or 2, the item's label is indented.
 * @property {boolean} [back] - Whether the item is the row that closes a submenu on a phone.
 * @property {boolean} [disabled] - Whether the item cannot be chosen.
 * @property {boolean} [pinned] - Whether the item stays listed under any search text, as the row that clears a value does.
 * @property {boolean | 'mixed'} [checked] - Whether the item is the chosen one, or `'mixed'` when only some of what it stands for are.
 * @property {boolean} [bulk] - Whether the item is the Select all row the menu adds, which sets or clears every listed target.
 * @property {string} [note] - Dimmer text after the item's label.
 * @property {MenuItem[]} [submenu] - The items of the submenu the item opens.
 * @property {string} [handle] - A team member's handle, shown as an avatar.
 * @property {boolean} [nobody] - Whether the item is the avatar for no one.
 * @property {string} [glyph] - A glyph for the leading slot.
 * @property {string} [type] - A ticket type, shown as its icon.
 * @property {string} [prio] - A priority, shown as its icon.
 * @property {string} [dot] - The color of a status dot.
 * @property {boolean} [danger] - Whether the item is styled as dangerous.
 * @property {string} [hint] - The item's tooltip.
 * @property {string} [badge] - A badge shown after the label.
 * @property {boolean} [skipStep] - Whether the arrows on a closed radio menu's trigger pass over the item.
 * @property {boolean} [keepOpen] - Whether the item's submenu stays open after a pick, for more picks.
 * @property {string} [submenuLabel] - The accessible name of the item's submenu.
 */

/**
 * Provides the open state, position and keyboard handling of a menu that opens under its trigger. A menu of radio
 * choices also works like a native select while it is closed and focused: `triggerKeydown`, on the trigger, steps the
 * choice with the arrows, Home and End by calling `onStep` with the new key, and opens with Alt+Down. A screen reader
 * hears the new choice named after `props.name`. At phone width the menu rises as a bottom sheet over a scrim,
 * anchored to the window, so it is not placed on its trigger. An item with a submenu opens a second panel beside the
 * menu, its top level with the item, on the right of the menu or on the left when the window has no room. On a phone
 * the sheet shows the submenu's items under a back row in place of the menu's. At desktop width, pointing at an item
 * with a submenu opens it after 100 ms with focus staying on that item, and pointing at another item closes it after
 * 200 ms unless the pointer reaches the submenu panel first.
 *
 * A menu with `props.searchable` narrows its list by `query`, the text typed in its search field: a plain item stays
 * while its label holds the text, ignoring case and the spaces around it, and a pinned item always stays. A heading
 * stays while an item under it does, and no separator is left first, last or doubled. `noMatches` is true when the
 * text matches no item. Once typing pauses for 500 ms the number of matches is announced, and the text is cleared
 * when the menu opens and when it closes.
 *
 * A searchable menu of checkbox items also lists a Select all row first, then the pinned rows, then a separator. The
 * row ticks every plain item the query leaves listed (never a pinned, disabled or submenu item), reads Deselect all
 * once every one is ticked, is mixed while only some are, and names the number of matches under a query. A pick on it
 * calls `onPickAll` once and never `onPick`. A radio menu, a menu with nothing to tick and an open submenu list none.
 *
 * @param {{ items?: MenuItem[], itemTitle: string, itemValue: string, role?: string, name?: string, keepOpen?: boolean, openOnArrow?: boolean, searchable?: boolean }} props - The menu's props: its items,
 *   the keys of an item that hold its text and its identity, the role of its items, the name a screen reader hears
 *   with a new choice, whether it stays open after a pick, and whether Down alone opens it from the closed trigger
 *   and the arrows do not step the choice, and whether its list narrows by a typed query.
 * @param {(key: string) => void} onPick - Called with the key of the item chosen.
 * @param {import('vue').Ref} panel - The menu's element once it is open.
 * @param {(key: string) => void} [onStep] - Called with the new key when the arrows step a closed radio menu.
 * @param {import('vue').Ref} [subPanel] - The second panel's element; a new ref when omitted.
 * @param {(keys: string[], checked: boolean) => void} [onPickAll] - Called with the keys of every target of the Select
 *   all row and whether to tick them, when that row is picked.
 * @returns {{
 *   isOpen: import('vue').Ref<boolean>,
 *   pos: import('vue').Ref<{ top: number, left: number, maxHeight: number }>,
 *   show: (el: globalThis.HTMLElement, from?: globalThis.HTMLElement, at?: { x: number, y: number } | null) => Promise<void>,
 *   hide: () => void,
 *   toggle: (e: globalThis.Event) => void,
 *   pick: (i: number, keepFocus?: boolean) => void,
 *   pickSub: (i: number) => void,
 *   keydown: (e: globalThis.KeyboardEvent) => void,
 *   triggerKeydown: (e: globalThis.KeyboardEvent) => void,
 *   hasGlyph: import('vue').ComputedRef<boolean>,
 *   subHasGlyph: import('vue').ComputedRef<boolean>,
 *   isPhone: import('vue').Ref<boolean>,
 *   view: import('vue').ComputedRef<MenuItem[]>,
 *   itemRows: import('vue').ComputedRef<{ title: string, value: string, raw: MenuItem }[]>,
 *   subItemRows: import('vue').ComputedRef<{ title: string, value: string, raw: MenuItem }[]>,
 *   sub: import('vue').Ref<number>,
 *   subPos: import('vue').Ref<{ top: number, left: number, side: string }>,
 *   openSub: (i: number, focusInto?: boolean) => Promise<void>,
 *   closeSub: (focusParent: boolean) => Promise<void>,
 *   hoverItem: (i: number) => void,
 *   hoverSub: () => void,
 *   query: import('vue').Ref<string>,
 *   noMatches: import('vue').ComputedRef<boolean>,
 * }} Whether the menu is open, the panel's position, the function that opens the menu under an element (returning
 *   focus to `from` when it closes, for a menu opened from somewhere other than its trigger, and at the point `at`
 *   when given), the function that closes it without returning focus, the function that opens or closes it from its
 *   trigger's event, the function that picks an item by its index in the panel's list, the function that picks a
 *   child of the open submenu, the keydown handler of the panel, the keydown handler of the trigger, whether any row
 *   has a glyph for the leading slot (a menu with none drops the slot), whether any row of the open submenu has one,
 *   whether the window is at phone width, what the main panel lists (the items, or on a phone with a submenu open, a back row and the submenu's items), the rows of
 *   the main panel and of the open submenu, read through the item keys, the index of
 *   the item whose submenu is open (or -1), the second panel's position and side, the function that opens a submenu,
 *   the function that closes it, the pointer handler for an item, and the pointer handler for the submenu panel,
 *   which keeps it open, the text typed in the search field, and whether it matches no item.
 */
export const useDropMenu = (props, onPick, panel, onStep, subPanel = ref(null), onPickAll = () => {}) => {
  const { stepTarget } = useStepSelect();
  const { announce } = useAnnounce();
  const isOpen = ref(false);
  const pos = ref({ top: 0, left: 0, maxHeight: 0 });
  const isPhone = useMediaQuery('(max-width: 760px)');
  // Whether any row has a glyph for the leading slot. A menu with none drops the slot, so its labels start at the edge.
  const hasGlyph = computed(() => props.items.some(hasLead));
  // The index of the item whose submenu is open, or -1.
  const sub = ref(-1);
  // Whether any row of the open submenu has a glyph for the leading slot, as hasGlyph says for the main panel.
  const subHasGlyph = computed(() => (props.items[sub.value]?.submenu ?? []).some(hasLead));
  const subPos = ref({ top: 0, left: 0, side: 'right' });
  // The text typed in the search field, trimmed and lower-cased.
  const query = ref('');
  const needle = computed(() => query.value.trim().toLowerCase());
  // Whether an item's label holds the query.
  const holds = (it) =>
    String(it[props.itemTitle] ?? '')
      .toLowerCase()
      .includes(needle.value);
  // What the main panel lists before narrowing: the items, or on a phone with a submenu open, a back row and the submenu's items.
  const listed = computed(() => {
    const parent = props.items[sub.value];
    if (!isPhone.value || !parent?.submenu) return props.items;
    return [
      {
        [props.itemValue]: 'back',
        [props.itemTitle]: parent[props.itemTitle],
        icon: IconChevronLeft,
        role: 'menuitem',
        back: true,
      },
      { separator: true },
      ...parent.submenu,
    ];
  });
  // Drops the separators that come first, last or directly after another.
  const tidy = (list) => {
    const out = [];
    for (const it of list) {
      if (it.separator && (!out.length || out[out.length - 1].separator)) continue;
      out.push(it);
    }
    if (out[out.length - 1]?.separator) out.pop();
    return out;
  };
  // The listed items narrowed by the query when the menu is searchable.
  const narrowed = computed(() => {
    if (!props.searchable || !needle.value) return listed.value;
    // A plain item stays when its label holds the query or it is pinned; a heading stays when a row kept before the
    // next heading follows it.
    const kept = [];
    let heading = null;
    for (const it of listed.value) {
      if (it.heading) {
        heading = it;
      } else if (it.separator) {
        kept.push(it);
      } else if (it.pinned || holds(it)) {
        if (heading) kept.push(heading);
        heading = null;
        kept.push(it);
      }
    }
    return tidy(kept);
  });
  // The items the Select all row ticks: the plain ones the narrowed list holds, with no pinned, disabled or submenu item.
  const targets = computed(() =>
    narrowed.value.filter(
      (it) => !it.separator && !it.heading && !it.back && !it.pinned && !it.disabled && !it.submenu,
    ),
  );
  const allTicked = computed(() => targets.value.length > 0 && targets.value.every((it) => it.checked === true));
  // What the main panel lists: the narrowed list, with a Select all row and a separator first when the menu is a
  // searchable checkbox menu with something to tick. The pinned rows come right under the Select all row.
  const view = computed(() => {
    if (!props.searchable || props.role !== 'menuitemcheckbox' || sub.value >= 0 || !targets.value.length) {
      return narrowed.value;
    }
    const ticked = targets.value.filter((it) => it.checked === true).length;
    const count = targets.value.length;
    const bulk = {
      [props.itemValue]: 'select-all',
      [props.itemTitle]: allTicked.value ? 'Deselect all' : 'Select all',
      bulk: true,
      role: 'menuitemcheckbox',
      checked: allTicked.value || (ticked > 0 ? 'mixed' : false),
    };
    if (needle.value) bulk.note = count === 1 ? '1 match' : `${count} matches`;
    const pinned = narrowed.value.filter((it) => it.pinned);
    const rest = tidy(narrowed.value.filter((it) => !it.pinned));
    return [bulk, ...pinned, { separator: true }, ...rest];
  });
  // Whether the query matches no item. A pinned row kept only for being pinned does not count.
  const noMatches = computed(
    () =>
      !!props.searchable &&
      !!needle.value &&
      props.items.length > 0 &&
      !narrowed.value.some((it) => !it.separator && !it.heading && holds(it)),
  );
  // The rows of the main panel, and of the open submenu, read through the item keys.
  const itemRows = useItems(
    reactive({ items: view, itemTitle: toRef(props, 'itemTitle'), itemValue: toRef(props, 'itemValue') }),
  );
  const subItemRows = useItems(
    reactive({
      items: computed(() => props.items[sub.value]?.submenu ?? []),
      itemTitle: toRef(props, 'itemTitle'),
      itemValue: toRef(props, 'itemValue'),
    }),
  );
  let anchor = null;
  let opener = null;
  // The pending hover timer, which opens or closes a submenu.
  let hoverTimer = null;
  // The pending timer that announces the number of matches.
  let announceTimer = null;

  const announceMatches = () => {
    const n = narrowed.value.filter((it) => !it.separator && !it.heading && holds(it)).length;
    if (n === 0) announce('No matches');
    else if (n === 1) announce('1 match');
    else announce(`${n} matches`);
  };

  const clearAnnounce = () => {
    clearTimeout(announceTimer);
    announceTimer = null;
  };

  watch(query, () => {
    clearAnnounce();
    if (needle.value && isOpen.value) announceTimer = setTimeout(announceMatches, ANNOUNCE_DELAY);
  });

  const clearHover = () => {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  };

  const rows = () => {
    return [...(panel.value?.querySelectorAll('[role^="menuitem"]') ?? [])];
  };

  // The search field's input in the open panel, or null when the panel has none.
  const field = () => panel.value?.querySelector('.drop-menu-search input') ?? null;

  const subRows = () => {
    return [...(subPanel.value?.querySelectorAll('[role^="menuitem"]') ?? [])];
  };

  const focusRow = (i, list = rows()) => {
    if (list.length) list[(i + list.length) % list.length].focus();
  };

  // The place in rows() of the item at index i of the main panel's list, which also has separators and headings.
  const rowIndex = (i) => view.value.slice(0, i).filter((it) => !it.separator && !it.heading).length;
  // The item the row at index i of the focused panel stands for.
  const itemOf = (i) => view.value.filter((it) => !it.separator && !it.heading)[i];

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
    clearAnnounce();
    if (!isOpen.value) return;
    query.value = '';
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
    query.value = '';
    isOpen.value = true;
    document.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    await nextTick();
    if (!isPhone.value) place(r);
    const input = field();
    if (props.searchable && input) {
      input.focus();
      return;
    }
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
   * The pointer is on the item at index i of the main panel: focus follows it unless the search field holds focus, so
   * typing carries on, and its submenu opens after a short wait while an open submenu of another item closes after a
   * longer one. A phone has no hover.
   *
   * @param {number} i - The item's index in the panel's list.
   */
  const hoverItem = (i) => {
    if (isPhone.value) return;
    const it = view.value[i];
    if (!it || it.separator || it.heading) return;
    clearHover();
    const input = field();
    if (!input || document.activeElement !== input) rows()[rowIndex(i)]?.focus();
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

  // keepFocus leaves focus where it is after a pick that keeps the menu open, as when the pick is made from the field.
  const pick = (i, keepFocus = false) => {
    const it = view.value[i];
    if (!it || it.separator || it.heading || it.disabled) return;
    if (it.back) {
      closeSub(true);
      return;
    }
    if (it.submenu) {
      openSub(i);
      return;
    }
    if (it.bulk) {
      onPickAll(
        targets.value.map((t) => t[props.itemValue]),
        !allTicked.value,
      );
      if (props.keepOpen) {
        if (!keepFocus) nextTick(() => focusRow(rowIndex(i)));
      } else close(true);
      return;
    }
    const sheet = isPhone.value && sub.value >= 0;
    onPick(it[props.itemValue]);
    if (sheet ? props.items[sub.value]?.keepOpen : props.keepOpen) {
      if (!keepFocus) nextTick(() => focusRow(rowIndex(i)));
    } else close(true);
  };

  // The keys of the search field: Down enters the rows, Enter picks the first match once text is typed, Tab closes, and the rest edit the
  // text, so a printable key stops here and no board shortcut or typeahead sees it.
  const fieldKeydown = (e) => {
    if (e.key === 'ArrowDown') {
      focusRow(0);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Enter confirms an input method's text, and with nothing typed it picks nothing.
      if (e.isComposing || !needle.value) return;
      const at = view.value.findIndex(
        (it) => !it.separator && !it.heading && !it.back && !it.bulk && !it.pinned && !it.disabled && !it.submenu,
      );
      if (at >= 0) pick(at, true);
    } else if (e.key === 'Tab') {
      close(true);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.stopPropagation();
    }
  };

  // Picks the child at index i of the open submenu, which closes both panels unless its item keeps the submenu open.
  const pickSub = (i) => {
    const child = props.items[sub.value]?.submenu?.[i];
    if (!child || child.separator || child.disabled) return;
    onPick(child[props.itemValue]);
    if (props.items[sub.value].keepOpen) nextTick(() => focusRow(i, subRows()));
    else close(true);
  };

  const keydown = (e) => {
    if (e.target && e.target === field()) {
      fieldKeydown(e);
      return;
    }
    const inSub = !!subPanel.value?.contains(document.activeElement);
    const list = inSub ? subRows() : rows();
    const i = list.indexOf(document.activeElement);
    const item = inSub ? null : itemOf(i);
    if (e.key === 'ArrowDown') focusRow(i + 1, list);
    else if (e.key === 'ArrowUp' && i === 0 && !inSub && props.searchable && field()) field().focus();
    else if (e.key === 'ArrowUp') focusRow(i < 0 ? list.length - 1 : i - 1, list);
    else if (e.key === 'Home') focusRow(0, list);
    else if (e.key === 'End') focusRow(list.length - 1, list);
    else if (e.key === 'Tab') close(true);
    else if (e.key === 'ArrowLeft' && (inSub || (isPhone.value && sub.value >= 0))) closeSub(true);
    else if (item?.submenu && ['ArrowRight', 'Enter', ' '].includes(e.key)) openSub(props.items.indexOf(item));
    else if (item?.back && ['Enter', ' '].includes(e.key)) closeSub(true);
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      // Typing jumps to the next row, after the focused one and wrapping, whose label starts with the letter. The event
      // stops here so no board shortcut runs while the menu is open.
      const items = (inSub ? (props.items[sub.value]?.submenu ?? []) : view.value).filter(
        (it) => !it.separator && !it.heading,
      );
      const typed = e.key.toLowerCase();
      for (let step = 1; step <= list.length; step++) {
        const at = (Math.max(i, -1) + step) % list.length;
        if (
          String(items[at]?.[props.itemTitle] ?? '')
            .toLowerCase()
            .startsWith(typed)
        ) {
          focusRow(at, list);
          break;
        }
      }
      e.stopPropagation();
    } else return;
    if (e.key !== 'Tab') e.preventDefault();
  };

  const triggerKeydown = (e) => {
    if (props.role !== 'menuitemradio' || isOpen.value || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.altKey || props.openOnArrow) {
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
    onStep(to[props.itemValue]);
    if (props.name) announce(`${props.name} ${to[props.itemTitle]}`);
  };

  onScopeDispose(() => {
    clearHover();
    clearAnnounce();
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
    subHasGlyph,
    isPhone,
    view,
    itemRows,
    subItemRows,
    sub,
    subPos,
    openSub,
    closeSub,
    hoverItem,
    hoverSub,
    query,
    noMatches,
  };
};
