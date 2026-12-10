import { nextTick } from 'vue';

/** The selector of the card drawn for a ticket code. */
const cardSelector = (code) => `[data-card="${CSS.escape(code)}"]`;

/**
 * The focus targets of the board: a card, and the fold button of a lane that stands in for a card the lane does not
 * draw while it is collapsed. Each waits for the board to draw before it looks.
 *
 * @returns {{
 *   cardSelector: (code: string) => string,
 *   focusCard: (code: string) => Promise<void>,
 *   focusToggle: (column: string) => Promise<void>,
 * }} The selector of the card drawn for a ticket code, the function that focuses that card where it now is, and the
 *   function that focuses the fold button of a lane.
 */
export const useBoardFocus = () => {
  // Focuses the card where it now is once the board has drawn it there.
  const focusCard = async (code) => {
    await nextTick();
    /** @type {HTMLElement | null} */
    const el = document.querySelector(cardSelector(code));
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest' });
  };

  // Focuses the fold button of a lane, which stands in for a card the lane does not draw while it is collapsed.
  const focusToggle = async (column) => {
    await nextTick();
    /** @type {HTMLElement | null} */
    const el = document
      .querySelector(`[data-column="${CSS.escape(column)}"]`)
      ?.closest('[data-kanban-column]')
      ?.querySelector('[data-column-toggle]');
    el?.focus({ preventScroll: true });
  };

  return { cardSelector, focusCard, focusToggle };
};
