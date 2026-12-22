import { computed, nextTick, toValue } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardView } from '@/composables/useBoardView.js';

// The sort only a resolved lane offers, listed after the board's own.
const RECENTLY_DONE = { key: 'resolved', label: 'Recently done' };

/**
 * The sort choices of one board lane, the same in the lane's menu and under the button in its head: Same as the board,
 * the board's sorts and, on a resolved lane, Recently done.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} name - The lane's column name.
 * @param {import('vue').MaybeRefOrGetter<string>} title - The lane's shown title.
 * @returns {{
 *   items: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   label: import('vue').ComputedRef<string | null>,
 *   pick: (key: string) => void,
 * }} The radio rows as `DropMenu` items, keyed `sort:` and the sort's field, the label of the lane's own sort (null
 *   while the lane follows the board's) and the handler for the key of the picked row.
 */
export const useLaneSort = (name, title) => {
  const { laneSort, setLaneSort } = useBoardView();
  const { sortItems } = useBoardSort();
  const { isResolved } = useBoard();
  const { announce } = useAnnounce();
  const { focusLaneActions } = useBoardFocus();

  const choices = computed(() => (isResolved(toValue(name)) ? [...sortItems.value, RECENTLY_DONE] : sortItems.value));

  const label = computed(() => {
    const own = laneSort(toValue(name));
    return choices.value.find((choice) => choice.key === own)?.label ?? null;
  });

  const items = computed(() => {
    const own = laneSort(toValue(name));
    /** Builds the radio row of one choice. */
    const row = (key, text, checked) => ({ key: `sort:${key}`, label: text, role: 'menuitemradio', checked });
    return [
      row('board', 'Same as the board', own === null),
      { separator: true },
      ...choices.value.map((choice) => row(choice.key, choice.label, own === choice.key)),
    ];
  });

  /** Sorts the lane by the picked row and announces it. */
  const pick = (key) => {
    const column = toValue(name);
    setLaneSort(column, key.slice('sort:'.length));
    const picked = label.value;
    announce(picked ? `${toValue(title)} sorted by ${picked}` : `${toValue(title)} follows the board's sort`);
    // A lane that follows the board loses its sort button, which may be the control the menu is about to return focus
    // to, so focus moves a tick later.
    if (!picked) nextTick(() => focusLaneActions(column));
  };

  return { items, label, pick };
};
