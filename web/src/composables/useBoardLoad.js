import { onMounted } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

// Loads the board once the view is on screen.
export function useBoardLoad() {
  const { error, load } = useBoard();
  onMounted(load);
  return { error, load };
}
