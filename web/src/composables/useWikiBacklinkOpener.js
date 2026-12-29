// The backlink row that opened the last ticket, which takes the focus back when the drawer closes.
/** @type {{ el: HTMLElement, code: string } | null} */
let opener = null;

/**
 * Remembers which backlink row opened a ticket, between the list under a page and the page's focus.
 *
 * @returns {{
 *   opened: (el: HTMLElement, code: string) => void,
 *   takeOpener: (code: string) => HTMLElement | null,
 *   dropOpener: () => void,
 * }} The function that remembers a row, the function that returns the row that opened that ticket, once, or null when no
 *   row on screen did, and the function that forgets the row.
 */
export const useWikiBacklinkOpener = () => {
  const opened = (el, code) => {
    opener = { el, code };
  };

  const dropOpener = () => {
    opener = null;
  };

  const takeOpener = (code) => {
    const held = opener;
    opener = null;
    return held?.code === code && held.el.isConnected ? held.el : null;
  };

  return { opened, takeOpener, dropOpener };
};
