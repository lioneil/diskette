import { nextTick, ref } from 'vue';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';

const MOVES = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End']);
const OPENS = new Set(['Enter', 'ArrowRight']);

// The epic last focused. It takes Tab while it is shown; otherwise the first shown epic does.
const current = ref('');

// The ticket the drawer was last opened on from the Epics card or its sheet, and which of the two it was.
let opener = { code: '', from: '' };

// The element a move key reaches among a list of elements, stopping at the ends.
const stepIn = (list, el, key) => {
  const at = list.indexOf(el);
  if (key === 'ArrowDown') return list[Math.min(at + 1, list.length - 1)];
  if (key === 'ArrowUp') return list[Math.max(at - 1, 0)];
  if (key === 'Home') return list[0];
  return list.at(-1);
};

/**
 * The keyboard handling of the Epics card's tree. On an epic, Up, Down, Home and End move among the epics of its list
 * and stop at the ends; Enter and Right open a collapsed epic and move to its first ticket, or keep focus on an epic
 * with none; Left collapses an open epic. On a ticket line, Up, Down, Home and End move among the lines of its own
 * epic, Left goes to the epic and Enter clicks the line. Keys from anything else in the tree, such as the epic's filter
 * button, and keys held with Ctrl, Meta, Alt or Shift are left alone. Exactly one epic takes Tab: the last one focused
 * while it is shown, otherwise the first. The card binds the two handlers on its list area. It also remembers which
 * ticket the drawer was opened on from the card or its sheet, so focus can go back there when the drawer closes.
 *
 * @returns {{
 *   isTabbable: (code: string) => boolean,
 *   onFocusin: (e: FocusEvent) => void,
 *   onKeydown: (e: KeyboardEvent) => void,
 *   rememberOpener: (code: string, from: 'card' | 'sheet') => void,
 *   takeOpener: (code: string) => '' | 'card' | 'sheet',
 * }} Whether an epic takes Tab, the focus and key handlers of the card's list area, the function that remembers a
 *   ticket opened from the card or the sheet, and the function that says where a ticket was opened from, `''` when it is
 *   not the one remembered, and forgets it.
 */
export const usePlanningEpicsNavigation = () => {
  const { visibleCodes, isExpanded, expand, collapse } = usePlanningEpics();

  const isTabbable = (code) => {
    const codes = visibleCodes.value;
    return (codes.includes(current.value) ? current.value : codes[0]) === code;
  };

  const onFocusin = (e) => {
    const code = e.target.closest?.('[data-epic]')?.dataset.epic;
    if (code) current.value = code;
  };

  // Focuses the first ticket line of an epic, and keeps focus on the epic when it has none.
  const enter = (item, head) => {
    /** @type {HTMLElement | null} */ (item.querySelector('[data-epic-ticket]'))?.focus();
    if (!item.querySelector('[data-epic-ticket]')) head.focus();
  };

  const onEpicKey = (head, key) => {
    const code = head.dataset.epic;
    if (MOVES.has(key)) {
      const heads = [...(head.closest('[role="tree"]')?.querySelectorAll('[data-epic]') ?? [])];
      /** @type {HTMLElement | undefined} */ (stepIn(heads, head, key))?.focus();
    } else if (OPENS.has(key)) {
      const item = head.closest('[data-epic-item]');
      if (isExpanded(code)) enter(item, head);
      else {
        expand(code);
        nextTick(() => enter(item, head));
      }
    } else if (key === 'ArrowLeft') {
      collapse(code);
    }
  };

  const onLineKey = (line, key) => {
    const item = line.closest('[data-epic-item]');
    if (MOVES.has(key)) {
      const lines = [...item.querySelectorAll('[data-epic-ticket]')];
      /** @type {HTMLElement | undefined} */ (stepIn(lines, line, key))?.focus();
    } else if (key === 'ArrowLeft') {
      /** @type {HTMLElement | null} */ (item.querySelector('[data-epic]'))?.focus();
    } else if (key === 'Enter') {
      line.click();
    }
  };

  const onKeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const el = e.target;
    const isHead = el.matches?.('[data-epic]');
    const isLine = el.matches?.('[data-epic-ticket]');
    if (!isHead && !isLine) return;
    const handled = isHead
      ? MOVES.has(e.key) || OPENS.has(e.key) || e.key === 'ArrowLeft'
      : MOVES.has(e.key) || e.key === 'ArrowLeft' || e.key === 'Enter';
    if (!handled) return;
    e.preventDefault();
    if (isHead) onEpicKey(el, e.key);
    else onLineKey(el, e.key);
  };

  const rememberOpener = (code, from) => {
    opener = { code, from };
  };

  const takeOpener = (code) => {
    const from = opener.code === code ? opener.from : '';
    opener = { code: '', from: '' };
    return /** @type {'' | 'card' | 'sheet'} */ (from);
  };

  return { isTabbable, onFocusin, onKeydown, rememberOpener, takeOpener };
};
