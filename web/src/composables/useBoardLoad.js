import { onMounted } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useSprints } from '@/composables/useSprints.js';

// Loads the board and the sprints once the view is on screen.
export const useBoardLoad = () => {
  const { error, load } = useBoard();
  onMounted(load);
  // The Done column's sprint window needs the active sprint.
  onMounted(useSprints().loadSprints);
  // The description editor is a chunk of its own; fetch it once the board is idle so opening it is instant.
  onMounted(() => (window.requestIdleCallback ?? setTimeout)(() => import('@/composables/useEditorKit.js')));
  return { error, load };
};
