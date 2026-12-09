import { computed, reactive } from 'vue';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

// The row each list last had focus on. The open groups' rows and the closed sprints' rows are two lists, each one Tab
// stop, so Tab passes from the first list to the Closed sprints toggle and on.
const current = reactive({ main: '', closed: '' });

/**
 * The rows the Planning page shows, as lists of ticket codes in page order with collapsed groups and the rows a
 * filter hides left out, and the roving Tab stop on each list.
 *
 * @returns {{
 *   isTabbable: (list: 'main' | 'closed', code: string) => boolean,
 *   stepFrom: (list: 'main' | 'closed', code: string, key: string) => string | undefined,
 *   remember: (list: 'main' | 'closed', code: string) => void,
 *   shownCodes: (list: 'main' | 'closed') => string[],
 * }} Whether a row takes Tab, the row a key moves to, a note of the row that has focus, and a list's shown codes.
 */
export const usePlanningRows = () => {
  const { active, planned, closed, backlog, hasSprints } = usePlanningGroups();
  const { shownRowsFor } = usePlanningFilter();
  const { isCollapsed, closedOpen } = usePlanningCollapse();

  const shown = (groups) => groups.filter((g) => !isCollapsed(g)).flatMap((g) => shownRowsFor(g).map((t) => t.code));
  const codes = {
    main: computed(() =>
      shown([...(active.value ? [active.value] : []), ...planned.value, ...(hasSprints.value ? [backlog] : [])]),
    ),
    closed: computed(() => (closedOpen.value ? shown(closed.value) : [])),
  };

  // The row last focused takes Tab while it is shown; otherwise the first row does.
  const isTabbable = (list, code) => {
    const rows = codes[list].value;
    return (rows.includes(current[list]) ? current[list] : rows[0]) === code;
  };

  const remember = (list, code) => {
    current[list] = code;
  };

  // Up and Down move one row and stop at the ends; Home and End go to the first and last row.
  const stepFrom = (list, code, key) => {
    const rows = codes[list].value;
    const at = rows.indexOf(code);
    if (key === 'ArrowDown') return rows[Math.min(at + 1, rows.length - 1)];
    if (key === 'ArrowUp') return rows[Math.max(at - 1, 0)];
    if (key === 'Home') return rows[0];
    if (key === 'End') return rows.at(-1);
    return undefined;
  };

  const shownCodes = (list) => codes[list].value;

  return { isTabbable, stepFrom, remember, shownCodes };
};
