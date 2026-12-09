import { computed, effectScope, onScopeDispose } from 'vue';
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
let text;

// Makes the selection over the shown rows of the open groups, which a viewer who cannot write has none of, and the line
// that says how many are selected and what they add up to.
const wire = () => {
  const { shownCodes } = usePlanningRows();
  const { canWrite } = useMeta();
  const { tickets } = useBoard();
  const { count: phrase } = useFormat();
  state = useMultiSelect(() => (canWrite.value ? shownCodes('main') : []));
  const points = computed(() => {
    const chosen = new Set(state.selected.value);
    return tickets.value.filter((t) => chosen.has(t.code)).reduce((sum, t) => sum + (t.points ?? 0), 0);
  });
  text = computed(() => `${state.count.value} selected · ${phrase(points.value, 'point')}`);
};

/**
 * The Planning page's one selection of ticket rows, which only the rows the page shows can join, the line that gives
 * how many are selected and their points, and a spoken note of each change.
 *
 * @param {{ clearOnLeave?: boolean }} [options] - `clearOnLeave` makes the scope that calls this clear the selection,
 *   with no announcement, when it ends; false when omitted.
 * @returns {{
 *   selected: import('vue').ComputedRef<string[]>,
 *   count: import('vue').ComputedRef<number>,
 *   text: import('vue').ComputedRef<string>,
 *   canSelect: import('vue').ComputedRef<boolean>,
 *   isSelected: (code: string) => boolean,
 *   toggle: (code: string) => void,
 *   extendTo: (code: string) => void,
 *   selectGroup: (group: { code: string, state: string }) => void,
 *   selectAll: () => void,
 *   clear: () => void,
 * }} The selected codes in page order, how many there are, the line that gives the count and the points of the selected
 *   tickets, whether the viewer can select, and the functions that change the selection.
 */
export const usePlanningSelection = ({ clearOnLeave = false } = {}) => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  const { canWrite } = useMeta();
  const { announce } = useAnnounce();
  const { shownCodes } = usePlanningRows();
  const { shownRowsFor } = usePlanningFilter();

  const said = () => announce(`${state.count.value} selected`);

  const toggle = (code) => {
    const isSelectedBefore = state.isSelected(code);
    state.toggle(code);
    const isSelectedAfter = state.isSelected(code);
    if (isSelectedAfter === isSelectedBefore) return;
    announce(`${code} ${isSelectedAfter ? 'selected' : 'deselected'}, ${state.count.value} selected`);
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
    const hasSelection = state.count.value > 0;
    state.clear();
    if (hasSelection) announce('Selection cleared');
  };
  if (clearOnLeave) onScopeDispose(state.clear);

  return {
    selected: state.selected,
    count: state.count,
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
