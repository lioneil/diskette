import { nextTick, ref, watch } from 'vue';

/**
 * Provides the highlighted entry of a list that arrow keys move through and Enter runs. A reload keeps the highlighted
 * entry while it is still listed; the reset sources reset it.
 *
 * @param {import('vue').Ref<Array<{ code?: string, label?: string }>>} items - The entries of the list; an entry is
 *   told from another by its code, or its label when it has no code.
 * @param {(item: { code?: string, label?: string }) => void} run - Called with the entry that Enter or runAt runs.
 * @param {string} idPrefix - The start of the DOM id of each entry (the prefix plus its index), which is how the
 *   highlighted entry is scrolled into view.
 * @param {Array<import('vue').Ref>} [reset] - Sources that put the highlight back on the first entry when they change;
 *   none when omitted.
 * @returns {{
 *   selected: import('vue').Ref<number>,
 *   select: (i: number) => void,
 *   move: (by: number) => void,
 *   runAt: (i: number) => void,
 *   runSelected: () => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 * }} The index of the highlighted entry, the function that highlights an index, the function that moves the highlight
 *   by a step and wraps at the ends, the function that runs the entry at an index, the function that runs the
 *   highlighted entry, and the keydown handler for the arrow keys and Enter.
 */
export const useListNavigation = (items, run, idPrefix, reset = []) => {
  const selected = ref(0);

  // A reload keeps the highlighted entry while it is still listed; the reset sources (declared after, so they win) reset it.
  watch(items, (now, before) => {
    const was = before[selected.value];
    const at = was ? now.findIndex((x) => (x.code ?? x.label) === (was.code ?? was.label)) : -1;
    selected.value = at < 0 ? 0 : at;
  });
  watch(reset, () => {
    selected.value = 0;
  });

  const select = (i) => {
    selected.value = i;
  };

  const move = (by) => {
    if (!items.value.length) return;
    selected.value = (selected.value + by + items.value.length) % items.value.length;
    nextTick(() => document.getElementById(`${idPrefix}${selected.value}`)?.scrollIntoView({ block: 'nearest' }));
  };

  const runAt = (i) => {
    const item = items.value[i];
    if (!item) return;
    run(item);
  };

  const runSelected = () => {
    runAt(selected.value);
  };

  const onKeydown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runSelected();
    }
  };

  return { selected, select, move, runAt, runSelected, onKeydown };
};
