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

// The box of the character at index, in the window's coordinates. A textarea tells nothing about its characters, so the
// text up to that one is laid out again in a hidden copy that stands over the field.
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
  mark.textContent = field.value[index] || '.';
  document.body.append(copy);
  const found = mark.getBoundingClientRect();
  copy.remove();
  return found;
};

/**
 * Provides where a character of a textarea is drawn.
 *
 * @returns {{
 *   boxAt: (field: globalThis.HTMLTextAreaElement, index: number) => globalThis.DOMRect,
 * }} The function that gives the box of the field's character at index, in the window's coordinates.
 */
export const useTextAreaCaret = () => {
  return { boxAt };
};
