const focus = (el, select) => {
  el.focus();
  if (select) el.select();
  else if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
};

/**
 * Focuses the element when it mounts, or when the bound value turns true. An input also moves its caret to the end of
 * its text, or selects the text when the value is 'select'.
 *
 * @type {import('vue').Directive}
 */
export default {
  /**
   * Focuses the element unless the bound value is false.
   *
   * @param {HTMLInputElement} el - The element.
   * @param {{ value: boolean | string }} binding - The directive binding.
   */
  mounted(el, { value }) {
    if (value !== false) focus(el, value === 'select');
  },
  /**
   * Focuses the element when the bound value turns true.
   *
   * @param {HTMLInputElement} el - The element.
   * @param {{ value: boolean | string, oldValue: boolean | string }} binding - The directive binding.
   */
  updated(el, { value, oldValue }) {
    if (value === true && oldValue !== true) focus(el, false);
  },
};
