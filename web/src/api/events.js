/**
 * One live update of a ticket, a sprint file or a wiki page: `kind` is added, updated, removed or moved, and `hash` is
 * empty for removed and for every sprint.
 *
 * @typedef {object} Event
 * @property {string} kind - What happened: added, updated, removed or moved.
 * @property {string} code - The code of the ticket or sprint, empty for a wiki page.
 * @property {string} hash - The hash of the file after the change.
 * @property {string} [page] - The path of the wiki page, which only a wiki page's event has.
 * @property {string} [to] - The new path of a removed wiki page that the server renamed.
 */

/**
 * Opens the live event stream. EventSource reconnects on its own after an error.
 *
 * @param {(event: Event) => void} onEvent - Called with each event the stream sends.
 * @param {() => void} [onOpen] - Called when the stream opens.
 * @param {(e: globalThis.Event) => void} [onError] - Called when the stream fails.
 * @returns {EventSource} The open stream.
 */
export const openEvents = (onEvent, onOpen, onError) => {
  const es = new EventSource('/api/v1/events');
  es.onopen = () => onOpen?.();
  es.onerror = (e) => onError?.(e);
  es.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data));
    } catch {
      // a frame that is not JSON carries nothing to act on
    }
  };
  return es;
};
