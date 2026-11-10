/**
 * Provides the action that opens a field chip's menu from the keyboard, by pressing the chip's button. A menu chip
 * renders as several root nodes, so the button is found by its field inside the chip's parent element.
 *
 * @param {import('vue').Ref<{ $el: Node } | null>} chip - The template ref of the chip.
 * @param {string} field - The field the chip shows.
 * @returns {{ open: () => void }} The function that presses the chip, which does nothing until the chip mounts.
 */
export const useChipOpen = (chip, field) => ({
  open: () =>
    chip.value?.$el?.parentElement
      ?.querySelector(/** @type {string} */ (`[data-f="${field}"]`))
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true })),
});
