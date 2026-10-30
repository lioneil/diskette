// Focuses the element when it mounts, or when the bound value turns true. An input also moves its
// caret to the end of its text, or selects the text when the value is 'select'.
const focus = (el, select) => {
  el.focus();
  if (select) el.select();
  else if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
};

export default {
  mounted(el, { value }) {
    if (value !== false) focus(el, value === 'select');
  },
  updated(el, { value, oldValue }) {
    if (value === true && oldValue !== true) focus(el, false);
  },
};
