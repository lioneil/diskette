import { nextTick } from 'vue';

/** Builds the selector of the card drawn for a ticket code. */
const cardSelector = (code) => `[data-card="${CSS.escape(code)}"]`;

/** Finds a button in the lane of a column, starting from the lane's list of cards. */
const laneButton = (column, selector) =>
  document
    .querySelector(`[data-column="${CSS.escape(column)}"]`)
    ?.closest('[data-kanban-column]')
    ?.querySelector(selector);

/**
 * The focus targets of the board: a card, the fold button of a lane that stands in for a card the lane does not draw
 * while it is collapsed, and the button of a lane's menu. Each waits for the board to draw before it looks.
 *
 * @returns {{
 *   cardSelector: (code: string) => string,
 *   focusCard: (code: string) => Promise<void>,
 *   focusToggle: (column: string) => Promise<void>,
 *   focusLaneActions: (column: string) => Promise<void>,
 * }} The selector of the card drawn for a ticket code, the function that focuses that card where it now is, the
 *   function that focuses the fold button of a lane, and the function that focuses the button of a lane's menu.
 */
export const useBoardFocus = () => {
  /** Focuses the card where it now is once the board has drawn it there. */
  const focusCard = async (code) => {
    await nextTick();
    /** @type {HTMLElement | null} */
    const el = document.querySelector(cardSelector(code));
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest' });
  };

  /** Focuses the fold button of a lane, which stands in for a card the lane does not draw while it is collapsed. */
  const focusToggle = async (column) => {
    await nextTick();
    /** @type {HTMLElement | null | undefined} */
    const el = laneButton(column, '[data-column-toggle]');
    el?.focus({ preventScroll: true });
  };

  /** Focuses the button that opens a lane's menu. */
  const focusLaneActions = async (column) => {
    await nextTick();
    /** @type {HTMLElement | null | undefined} */
    const el = laneButton(column, '[data-lane-actions]');
    el?.focus({ preventScroll: true });
  };

  return { cardSelector, focusCard, focusToggle, focusLaneActions };
};
