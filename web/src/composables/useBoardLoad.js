import { onMounted } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

// Loads the board once the view is on screen.
export function useBoardLoad() {
  const { error, load } = useBoard();
  onMounted(load);
  // The description editor is a chunk of its own; fetch it once the board is idle so opening it is instant.
  onMounted(() => (window.requestIdleCallback ?? setTimeout)(() => import('@/composables/useEditorKit.js')));
  return { error, load };
}
