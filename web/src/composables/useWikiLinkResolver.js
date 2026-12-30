const nameKey = (name) => name.toLowerCase().replaceAll(' ', '-');
const folderOf = (path) => path.slice(0, path.lastIndexOf('/') + 1);
const depth = (path) => path.split('/').length;

// The pages of each list by the key of their file name, made once for all the links drawn from one list.
/** @type {WeakMap<string[], Map<string, string[]>>} */
const indexes = new WeakMap();
const byName = (pages) => {
  let index = indexes.get(pages);
  if (!index) {
    index = new Map();
    for (const page of pages) {
      const key = nameKey(page.slice(folderOf(page).length));
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(page);
    }
    indexes.set(pages, index);
  }
  return index;
};

// What a link's name opens, from the page the link is on, empty when it is on none. A name is compared with a page's
// file name ignoring case, with a space and a hyphen as the same character. Of several pages, the one in the folder of
// `from` wins, else the one with the fewest folders, else the first in path order.
const resolve = (name, from, pages, keys, isTicket) => {
  const answer = (kind, page = '', ticket = '') => ({ kind, page, ticket });
  if (!name) return answer('heading', from);
  const code = name.toUpperCase();
  if (isTicket(code)) return answer('ticket', '', code);
  const elsewhere = (page) => Number(Boolean(from) && folderOf(page) !== folderOf(from));
  const named = byName(pages).get(nameKey(name)) ?? [];
  const [found] = [...named].sort((a, b) => elsewhere(a) - elsewhere(b) || depth(a) - depth(b) || (a < b ? -1 : 1));
  if (found) return answer('page', found);
  const isCode = keys.some((key) => {
    const prefix = `${key.toUpperCase()}-`;
    return code.startsWith(prefix) && /^[0-9]+$/.test(code.slice(prefix.length));
  });
  return answer(isCode ? 'missing-ticket' : 'missing-page');
};

/**
 * The rules that find what a double-bracket link opens. The command line and the server follow the same rules.
 *
 * @returns {{
 *   resolve: (name: string, from: string, pages: string[], keys: string[], isTicket: (code: string) => boolean) =>
 *     { kind: 'page' | 'ticket' | 'heading' | 'missing-ticket' | 'missing-page', page: string, ticket: string },
 * }} The function that takes a link's name, the path of the page the link is on (empty when on none), the paths of the
 *   wiki's pages, the project's ticket keys and whether a code is a ticket's, and returns what the name opens.
 */
export const useWikiLinkResolver = () => ({ resolve });
