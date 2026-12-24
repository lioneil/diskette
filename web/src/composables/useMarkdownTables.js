import { onScopeDispose } from 'vue';

const ATTRIBUTES = ['tabindex', 'role', 'aria-label'];

/** Makes the wrapper of a table that overflows a named Tab stop, and leaves one that fits out of the Tab order. */
const setTabStop = (table) => {
  const wrapper = table.parentElement;
  if (wrapper.scrollWidth <= wrapper.clientWidth) {
    for (const name of ATTRIBUTES) wrapper.removeAttribute(name);
    return;
  }
  wrapper.setAttribute('tabindex', '0');
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', table.caption?.textContent.trim() || 'Table, scrolls sideways');
};

/**
 * Lets the keyboard reach and scroll the tables of rendered Markdown that are wider than their column. Each table is
 * the child of a markdown-table wrapper, which scrolls.
 *
 * @returns {{
 *   observe: (el: globalThis.HTMLElement) => void,
 * }} The function that watches the tables in el, in place of any it watched before. A wrapper changes width with its
 *   drawer and a table with its images, so both are watched.
 */
export const useMarkdownTables = () => {
  /** @type {ResizeObserver | null} */
  let observer = null;

  const observe = (el) => {
    observer?.disconnect();
    if (typeof ResizeObserver === 'undefined') return;
    const tables = [...el.querySelectorAll('.markdown-table > table')];
    observer = new ResizeObserver(() => tables.forEach(setTabStop));
    for (const table of tables) {
      observer.observe(table);
      observer.observe(table.parentElement);
    }
  };

  onScopeDispose(() => observer?.disconnect());

  return { observe };
};
