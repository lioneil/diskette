import { computed, ref, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';

/**
 * Works out what a table's footer shows: the range of rows on the page, the page count and the page size menu. A page
 * or size change made in the footer is announced once the parent has applied it, so a screen reader hears the range the
 * table now shows. A change that does not come from the footer announces nothing.
 *
 * @param {{ page: number, itemsPerPage: number, itemsPerPageOptions: number[], itemsLength: number }} props - The
 *   footer's props, read reactively.
 * @param {(page: number) => void} onPage - Called with the page pressed.
 * @param {(itemsPerPage: number) => void} onItemsPerPage - Called with the page size chosen.
 * @returns {{
 *   range: import('vue').ComputedRef<string>,
 *   length: import('vue').ComputedRef<number>,
 *   sizeItems: import('vue').ComputedRef<{ key: string, label: string, checked: boolean }[]>,
 *   setPage: (page: number) => void,
 *   setItemsPerPage: (key: string) => void,
 * }} The range text such as `51 to 100 of 183`, the page count (at least 1), the menu items with the current size
 *   checked, and the functions that pass a new page or page size to the callbacks.
 */
export const useDataTableFooter = (props, onPage, onItemsPerPage) => {
  const { announce } = useAnnounce();
  // What the footer asked for, announced once the props hold it; null when no footer change waits.
  const pending = ref(null);

  const length = computed(() => Math.max(1, Math.ceil(props.itemsLength / props.itemsPerPage)));
  const range = computed(() => {
    const first = (props.page - 1) * props.itemsPerPage + 1;
    const last = Math.min(props.page * props.itemsPerPage, props.itemsLength);
    return `${first} to ${last} of ${props.itemsLength}`;
  });
  const sizeItems = computed(() =>
    props.itemsPerPageOptions.map((n) => ({ key: String(n), label: String(n), checked: n === props.itemsPerPage })),
  );

  const setPage = (page) => {
    if (page === props.page) return;
    pending.value = { page, itemsPerPage: props.itemsPerPage };
    onPage(page);
  };
  const setItemsPerPage = (key) => {
    if (Number(key) === props.itemsPerPage) return;
    // The table returns to page 1 on a size change, and that arrives after the size.
    pending.value = { page: 1, itemsPerPage: Number(key) };
    onItemsPerPage(Number(key));
  };

  watch(
    () => [props.page, props.itemsPerPage],
    () => {
      const asked = pending.value;
      if (!asked || asked.page !== props.page || asked.itemsPerPage !== props.itemsPerPage) return;
      pending.value = null;
      announce(`Showing ${range.value}`);
    },
    { flush: 'post' },
  );

  return { range, length, sizeItems, setPage, setItemsPerPage };
};
