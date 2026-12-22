import { useBoardView } from '@/composables/useBoardView.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/** Waits until no lane of the board is still changing width. */
const waitForLaneWidths = (lane) => {
  // Only the width transitions count: an endless animation elsewhere on the board never finishes.
  const widths = lane.parentElement
    .getAnimations({ subtree: true })
    .filter((a) => /** @type {CSSTransition} */ (a).transitionProperty === 'flex-basis');
  return Promise.allSettled(widths.map((a) => a.finished));
};

/**
 * The scroll that brings a lane to the left edge of the board, or as near to it as the board can scroll, once the other
 * lanes have collapsed. Under reduced motion the board moves there at once.
 *
 * @returns {{ scrollToLane: (column: string) => Promise<void> }} The function that scrolls to the lane of a column. It
 *   leaves the board where it is when that lane is no longer the only open one by the time the lanes have settled.
 */
export const useLaneScroll = () => {
  const { isolated } = useBoardView();
  const isMotionReduced = useMediaQuery('(prefers-reduced-motion: reduce)');

  /** Scrolls the board to the lane of a column after the lanes have changed width. */
  const scrollToLane = async (column) => {
    const lane = document.getElementById(`col-${column}`);
    if (!lane) return;
    // A scroll made before the other lanes have narrowed aims at where this one was.
    await waitForLaneWidths(lane);
    // Another lane may have been opened during the wait.
    if (!isolated(column)) return;
    // A behavior set here overrides the stylesheet, so reduced motion is read in script.
    const behavior = isMotionReduced.value ? 'auto' : 'smooth';
    lane.scrollIntoView({ inline: 'start', block: 'nearest', behavior });
  };

  return { scrollToLane };
};
