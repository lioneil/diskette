import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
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
export function useDropMenu(props, onPick, panel, onStep) {
  const { stepTarget } = useStepSelect();
  const { announce } = useAnnounce();
  const open = ref(false);
  const pos = ref({ top: 0, left: 0, maxHeight: 0 });
  const isPhone = useMediaQuery('(max-width: 760px)');
  // Whether any row has a glyph for the leading slot. A menu with none drops the slot, so its labels start at the edge.
  const hasGlyph = computed(() =>
    props.items.some((it) => it.handle || it.nobody || it.glyph || it.type || it.prio || it.dot || it.icon),
  );
  let anchor = null;
  let opener = null;

  function rows() {
    return [...(panel.value?.querySelectorAll('.mi') ?? [])];
  }

  function focusRow(i) {
    const list = rows();
    if (list.length) list[(i + list.length) % list.length].focus();
  }

  // at is a point { x, y } to open the menu at, as a context menu opens at the pointer.
  async function show(el, from = el, at = null) {
    anchor = el;
    opener = from;
    const r = at ? { top: at.y, bottom: at.y, left: at.x, right: at.x } : el.getBoundingClientRect();
    // The panel renders first as tall as the window allows, so its own height can be measured before it is placed.
    pos.value = { top: r.bottom + 4, left: r.left, maxHeight: window.innerHeight - 16 };
    open.value = true;
    document.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    await nextTick();
    if (!isPhone.value) place(r);
    const checked = rows().findIndex((row) => row.getAttribute('aria-checked') === 'true');
    focusRow(props.role === 'menuitemradio' && checked >= 0 ? checked : 0);
  }

  /**
   * Places the open panel on its trigger.
   * @param {DOMRect} r - The trigger's box.
   */
  function place(r) {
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
  }

  function close(restore) {
    if (!open.value) return;
    open.value = false;
    unlisten();
    if (restore) opener?.focus();
  }

  function unlisten() {
    document.removeEventListener('mousedown', outside);
    window.removeEventListener('keydown', escape, true);
    window.removeEventListener('resize', dismiss);
    window.removeEventListener('scroll', dismiss, true);
  }

  // The panel is positioned once under its button, so a resize or a scroll anywhere would strand it.
  // Scrolling inside the panel itself (a long list) keeps it open, and so does anything on a phone, whose sheet is
  // anchored to the window.
  function dismiss(e) {
    if (isPhone.value || (e.type === 'scroll' && panel.value?.contains(e.target))) return;
    close(true);
  }

  function toggle(e) {
    if (open.value) close(true);
    else show(e.currentTarget);
  }

  // Escape closes the menu wherever the focus is, a click on the panel's padding leaves it on the page. The window's
  // capture phase runs before every other Escape handler, so the drawer or dialog behind the menu stays open.
  function escape(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close(true);
  }

  function outside(e) {
    if (!panel.value?.contains(e.target) && !anchor?.contains(e.target) && !opener?.contains(e.target)) close(false);
  }

  function pick(i) {
    if (props.items[i].disabled) return;
    onPick(props.items[i].key);
    if (props.keepOpen) nextTick(() => focusRow(i));
    else close(true);
  }

  function keydown(e) {
    const list = rows();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') focusRow(i + 1);
    else if (e.key === 'ArrowUp') focusRow(i < 0 ? list.length - 1 : i - 1);
    else if (e.key === 'Home') focusRow(0);
    else if (e.key === 'End') focusRow(list.length - 1);
    else if (e.key === 'Tab') close(true);
    else return;
    if (e.key !== 'Tab') e.preventDefault();
  }

  function triggerKeydown(e) {
    if (props.role !== 'menuitemradio' || open.value || e.ctrlKey || e.metaKey || e.shiftKey) return;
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
  }

  onBeforeUnmount(unlisten);

  return { open, pos, show, hide: () => close(false), toggle, pick, keydown, triggerKeydown, hasGlyph, isPhone };
}
