import { useResizablePanel } from '@/composables/useResizablePanel.js';
import { PREFERENCES } from '@/preferences.js';

/**
 * The ticket drawer's width and the reading margin to its right. The margin reads the drawer's requested width and the
 * drawer reads the margin's clamped one, so neither waits on the other and the margin gives way first when the window
 * narrows.
 *
 * @returns {{
 *   drawer: import('@/composables/useResizablePanel.js').ResizablePanel,
 *   margin: import('@/composables/useResizablePanel.js').ResizablePanel,
 * }} The two panels' sizes and handle listeners.
 */
export const useDrawerSize = () => {
  /** The margin's width, read lazily because the margin is created after the drawer that reserves it. */
  const marginWidth = () => margin.width.value;
  const drawer = useResizablePanel({
    storageKey: PREFERENCES.drawerWidth,
    min: 360,
    initial: 480,
    gap: 160,
    reserve: marginWidth,
  });
  const margin = useResizablePanel({
    storageKey: PREFERENCES.drawerMargin,
    min: 0,
    initial: 0,
    gap: 160,
    reserve: drawer.wanted,
  });
  return { drawer, margin };
};
