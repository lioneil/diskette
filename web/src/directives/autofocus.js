// Focuses the element when it mounts, or when the bound value turns true. An input also moves its
// caret to the end of its text.
const focus = (el) => {
  el.focus();
  if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
};

export default {
  mounted(el, { value }) {
    if (value !== false) focus(el);
  },
  updated(el, { value, oldValue }) {
    if (value === true && oldValue !== true) focus(el);
  },
};
