/**
 * Reads which ticket an address names. A wiki page's path already names the page, so the ticket open over it is in the
 * `ticket` query; every other page has the ticket's code in its path. These functions take a route location, so they
 * also read the two ends of a navigation in a route guard.
 *
 * @returns {{
 *   isWiki: (route: { path: string }) => boolean,
 *   ticketOf: (route: Pick<import('vue-router').RouteLocationNormalized, 'path' | 'params' | 'query'>) => string,
 * }} The function that says whether an address is on the wiki, and the function that returns the code of the ticket an
 *   address opens (empty when it opens none).
 */
export const useTicketOf = () => {
  /**
   * Says whether an address is on the wiki.
   *
   * @param {{ path: string }} route - A route location.
   * @returns {boolean} Whether its path is /wiki or under it.
   */
  const isWiki = (route) => /^\/wiki(\/|$)/.test(route.path);

  /**
   * Returns the code of the ticket an address opens.
   *
   * @param {Pick<import('vue-router').RouteLocationNormalized, 'path' | 'params' | 'query'>} route - A route location.
   * @returns {string} The code, or an empty string.
   */
  const ticketOf = (route) => {
    // A repeated query parameter arrives as an array, which names no one ticket.
    if (isWiki(route)) return typeof route.query.ticket === 'string' ? route.query.ticket : '';
    // The routes /board/:code?, /planning/:code? and /tickets/:code? never repeat the parameter.
    return /** @type {string} */ (route.params.code) || '';
  };

  return { isWiki, ticketOf };
};
