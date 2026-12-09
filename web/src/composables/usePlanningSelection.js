import { computed, effectScope } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { useMultiSelect } from '@/composables/useMultiSelect.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';

// The selection and the order it follows are shared by every caller, so they are made once, in a scope no component owns.
/** @type {import('vue').EffectScope | undefined} */
let scope;
let state;

/** Makes the selection over the shown rows of the open groups, which a viewer who cannot write has none of. */
const wire = () => {
  const { shownCodes } = usePlanningRows();
  const { canWrite } = useMeta();
  state = useMultiSelect(() => (canWrite.value ? shownCodes('main') : []));
};

/**
 * The Planning page's one selection of ticket rows, which only the rows the page shows can join, with the points the
 * selected tickets add up to and a spoken note of each change.
 *
 * @returns {{
 *   selected: import('vue').ComputedRef<string[]>,
 *   count: import('vue').ComputedRef<number>,
 *   points: import('vue').ComputedRef<number>,
 *   text: import('vue').ComputedRef<string>,
 *   canSelect: import('vue').ComputedRef<boolean>,
 *   isSelected: (code: string) => boolean,
 *   toggle: (code: string) => void,
 *   extendTo: (code: string) => void,
 *   selectGroup: (group: { code: string, state: string }) => void,
 *   selectAll: () => void,
 *   clear: () => void,
 * }} The selected codes in page order, how many there are, their points, the line that says so, whether the viewer can
 *   select, and the functions that change the selection.
 */
export const usePlanningSelection = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const { canWrite } = useMeta();
  const { tickets } = useBoard();
  const { count: phrase } = useFormat();
  const { announce } = useAnnounce();
  const { shownCodes } = usePlanningRows();
  const { shownRowsFor } = usePlanningFilter();

  const points = computed(() => {
    const chosen = new Set(state.selected.value);
    return tickets.value.filter((t) => chosen.has(t.code)).reduce((sum, t) => sum + (t.points ?? 0), 0);
  });
  const text = computed(() => `${state.count.value} selected · ${phrase(points.value, 'point')}`);

  const said = () => announce(`${state.count.value} selected`);

  const toggle = (code) => {
    const was = state.isSelected(code);
    state.toggle(code);
    const now = state.isSelected(code);
    if (now === was) return;
    announce(`${code} ${now ? 'selected' : 'deselected'}, ${state.count.value} selected`);
  };
  const extendTo = (code) => {
    state.extendTo(code);
    said();
  };
  const selectGroup = (group) => {
    state.selectMany(shownRowsFor(group).map((t) => t.code));
    said();
  };
  const selectAll = () => {
    state.selectMany(shownCodes('main'));
    said();
  };
  const clear = () => {
    const had = state.count.value > 0;
    state.clear();
    if (had) announce('Selection cleared');
  };

  return {
    selected: state.selected,
    count: state.count,
    points,
    text,
    canSelect: canWrite,
    isSelected: state.isSelected,
    toggle,
    extendTo,
    selectGroup,
    selectAll,
    clear,
  };
};
