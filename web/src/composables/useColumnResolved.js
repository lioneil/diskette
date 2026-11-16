import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

/**
 * Tells whether a column is one the project marks resolved, such as done.
 *
 * @returns {{
 *   isResolved: (column: string) => boolean,
 * }} The function that says whether the named column is resolved. It follows the project's columns, so a computed that
 *   calls it updates when they load.
 */
export const useColumnResolved = () => {
  const { columns } = useBoard();
  const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
  const isResolved = (column) => resolved.value.has(column);
  return { isResolved };
};
