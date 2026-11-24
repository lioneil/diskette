import { onMounted } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useSprints } from '@/composables/useSprints.js';

/**
 * Loads the board and the sprints once the view is on screen.
 *
 * @returns {{
 *   error: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   load: (options?: { fresh?: boolean }) => Promise<void>,
 * }} The error the last load ended with, and the function that loads the board again.
 */
export const useBoardLoad = () => {
  const { error, load } = useBoard();
  onMounted(load);
  // The board's sprint scope needs the active sprint, so the lanes can leave out the tickets of other sprints.
  onMounted(useSprints().loadSprints);
  // The description editor is a chunk of its own; fetch it once the board is idle so opening it is instant.
  onMounted(() => (window.requestIdleCallback ?? setTimeout)(() => import('@/composables/useEditorKit.js')));
  return { error, load };
};
