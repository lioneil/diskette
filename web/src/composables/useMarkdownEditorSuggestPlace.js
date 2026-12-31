import { onScopeDispose, ref } from 'vue';

// Two rows: with less room than this on its side, the list takes the other side.
const LEAST_HEIGHT = 96;
const GAP = 6;
const EDGE = 8;

// The styles that decide where a textarea breaks its lines.
const COPIED = [
  'boxSizing',
  'borderStyle',
  'borderWidth',
  'padding',
  'font',
  'letterSpacing',
  'wordSpacing',
  'lineHeight',
  'textIndent',
  'textTransform',
  'tabSize',
  'whiteSpace',
  'overflowWrap',
  'wordBreak',
];

// The box of the character at index, in the window's coordinates. A textarea tells nothing about its characters, so its
// text is laid out again in a hidden copy that stands over the field. The text behind the character is laid out too,
// since a word that does not fit its line moves down as a whole.
const boxAt = (field, index) => {
  const style = getComputedStyle(field);
  const box = field.getBoundingClientRect();
  const copy = document.createElement('div');
  for (const name of COPIED) copy.style[name] = style[name];
  Object.assign(copy.style, {
    position: 'fixed',
    visibility: 'hidden',
    boxSizing: 'border-box',
    left: `${box.left - field.scrollLeft}px`,
    top: `${box.top - field.scrollTop}px`,
    width: `${box.width}px`,
  });
  copy.textContent = field.value.slice(0, index);
  const mark = copy.appendChild(document.createElement('span'));
  mark.textContent = field.value[index];
  copy.append(field.value.slice(index + 1));
  document.body.append(copy);
  const found = mark.getBoundingClientRect();
  copy.remove();
  return found;
};

// The top and bottom between which the text shows, inside every scroller around it and below a pinned toolbar.
const shownBetween = (text, pinned) => {
  let top = pinned?.getBoundingClientRect().bottom ?? -Infinity;
  let bottom = Infinity;
  for (let element = text; element && element !== document.body; element = element.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(element).overflowY)) continue;
    const box = element.getBoundingClientRect();
    top = Math.max(top, box.top);
    bottom = Math.min(bottom, box.bottom);
  }
  return { top, bottom };
};

/**
 * Provides where a list that opens on typing stands: under the line of what opened it, or above it without room,
 * following the line as the page scrolls or the window changes size.
 *
 * @param {string} id - The list's id.
 * @param {number} height - The list's greatest height, in pixels.
 * @param {import('vue').ShallowRef<import('@tiptap/core').Editor | null>} editor - TipTap, once it is mounted.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} area - The editor's root element.
 * @param {import('vue').Ref<string>} tab - The open tab: 'visual' or 'markdown'.
 * @param {import('vue').ShallowRef<{ at: number } | null>} match - Where what opened the list is, or null away from
 *   it.
 * @param {() => void} close - Closes the list, for a line that no longer shows.
 * @returns {{
 *   position: import('vue').Ref<Record<string, string>>,
 *   place: () => void,
 *   release: () => void,
 * }} The list's place as a style, the function that places the list, and the function that lets the next list choose
 *   its side again.
 */
export const useMarkdownEditorSuggestPlace = (id, height, editor, area, tab, match, close) => {
  const position = ref({});
  // The side of the line the open list is on.
  let side = '';

  // The side holds while the list is open, so it does not jump as the list narrows. The list stays inside the part of
  // the window that shows, which a phone's keyboard shortens.
  const place = () => {
    const list = document.getElementById(id);
    if (!list || !match.value) return;
    const { at } = match.value;
    const source = area.value?.querySelector('textarea');
    const isVisual = tab.value === 'visual';
    const line = isVisual ? editor.value.view.coordsAtPos(at, 1) : boxAt(source, at);
    const pinned = area.value?.querySelector('.markdown-editor-pinned-sticky');
    const shown = shownBetween(isVisual ? editor.value.view.dom : source, pinned);
    if (line.bottom <= shown.top || line.top >= shown.bottom) {
      close();
      return;
    }
    const view = window.visualViewport;
    const [left, top, width, shownHeight] = view
      ? [view.offsetLeft, view.offsetTop, view.width, view.height]
      : [0, 0, window.innerWidth, window.innerHeight];
    // The list's full height, its borders included.
    const full = Math.min(list.scrollHeight + list.offsetHeight - list.clientHeight, height);
    // Where the list would start below the line and end above it, kept inside what shows.
    const start = Math.max(top + EDGE, line.bottom + GAP);
    const end = Math.min(top + shownHeight - EDGE, line.top - GAP);
    const room = { below: top + shownHeight - EDGE - start, above: end - top - EDGE };
    side ||= full <= room.below || room.below >= room.above ? 'below' : 'above';
    const other = side === 'below' ? 'above' : 'below';
    if (room[side] < Math.min(full, LEAST_HEIGHT) && room[other] > room[side]) side = other;
    const tallest = Math.max(0, Math.min(height, room[side]));
    const x = Math.max(left + EDGE, Math.min(line.left - GAP, left + width - list.offsetWidth - EDGE));
    const y = side === 'below' ? start : end - Math.min(full, tallest);
    position.value = { left: `${x}px`, top: `${y}px`, maxHeight: `${tallest}px` };
  };

  const release = () => {
    side = '';
  };

  // The list's own scrolling moves nothing.
  const onMove = (e) => {
    if (e.target !== document.getElementById(id)) place();
  };
  const listeners = /** @type {[globalThis.EventTarget | null, string][]} */ ([
    [window, 'scroll'],
    [window, 'resize'],
    [window.visualViewport, 'resize'],
    [window.visualViewport, 'scroll'],
  ]);
  for (const [target, type] of listeners) target?.addEventListener(type, onMove, true);
  onScopeDispose(() => {
    for (const [target, type] of listeners) target?.removeEventListener(type, onMove, true);
  });

  return { position, place, release };
};
