import { nextTick, ref, watch } from 'vue';

// The highlighted entry of a list that arrow keys move through and Enter runs. run receives the item.
// reset lists sources that put the highlight back on the first entry when they change. idPrefix starts the DOM id
// of each entry (the prefix plus its index), which is how the highlighted entry is scrolled into view.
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
