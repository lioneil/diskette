import { ref } from 'vue';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';

const MOVES = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End']);

// The epic last focused. It takes Tab while it is shown; otherwise the first shown epic does.
const current = ref('');

// The epic the drawer was last opened on from the Epics card or its sheet, and which of the two it was.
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
 * The keyboard handling of the Epics card's list. On an epic's button, Up, Down, Home and End move among the epics of
 * its own list (the open ones or the done ones) and stop at the ends. Every other key, Enter and Space included, is
 * left to the button, and so are keys held with Ctrl, Meta, Alt or Shift. Exactly one epic takes Tab: the last one
 * focused while it is shown, otherwise the first. The card binds the two handlers on its list area. It also remembers
 * which ticket the drawer was opened on from the card or its sheet, so focus can go back there when the drawer closes.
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
  const { visibleCodes } = usePlanningEpics();

  const isTabbable = (code) => {
    const codes = visibleCodes.value;
    return (codes.includes(current.value) ? current.value : codes[0]) === code;
  };

  const onFocusin = (e) => {
    const code = e.target.closest?.('[data-epic]')?.dataset.epic;
    if (code) current.value = code;
  };

  const onKeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !MOVES.has(e.key)) return;
    const el = e.target;
    if (!el.matches?.('[data-epic]')) return;
    e.preventDefault();
    const list = [...(el.closest('[data-epic-list]')?.querySelectorAll('[data-epic]') ?? [])];
    /** @type {HTMLElement | undefined} */ (stepIn(list, el, e.key))?.focus();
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
