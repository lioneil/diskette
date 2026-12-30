// A letter, a mark, a number, a space, or one of _ . - and the / between folders.
const ALLOWED = /[\p{L}\p{M}\p{N} _.\-/]/u;

// The name with the spaces around each of its parts trimmed, which is what the page is called.
const tidy = (name) =>
  name
    .split('/')
    .map((part) => part.replace(/^ +| +$/g, ''))
    .join('/');

// Why a new page cannot have this name, in the server's words and order, or empty when it can.
const problem = (name, pages) => {
  const page = tidy(name);
  const parts = page.split('/');
  if (!parts.at(-1)) return 'Page name is required';
  if (parts.includes('')) return 'Page name has an empty folder name';
  const chars = [...page];
  const bad = chars.find((char, at) => !ALLOWED.test(char) || (char === '.' && (at === 0 || chars[at - 1] === '/')));
  if (bad) return `Page name has a character that is not allowed: ${bad}`;
  if (page.toLowerCase().endsWith('.md')) return 'Leave out .md';
  const lower = page.toLowerCase();
  return pages.some((other) => other.path.toLowerCase() === lower) ? 'Page already exists' : '';
};

// The words of a name or a title, with one space between them, or the text itself when it holds none.
const wordsOf = (text) => text.replace(/[-_ ]+/g, ' ').trim() || text;

// The heading a new page starts with: the last part of its path, in words, with a capital first letter.
const headingOf = (path) => {
  const [first, ...rest] = wordsOf(path.split('/').at(-1));
  return first.toUpperCase() + rest.join('');
};

// Whether a page's title is its file name in words, ignoring case.
const isNamedAfter = (title, path) => wordsOf(title).toLowerCase() === wordsOf(path.split('/').at(-1)).toLowerCase();

// The folder of a path with its trailing /, empty for a path at the top.
const folderOf = (path) => path.slice(0, path.lastIndexOf('/') + 1);

/**
 * The rules of a new wiki page's name, its heading and its folder.
 *
 * @returns {{
 *   problem: (name: string, pages: import('@/api/wiki.js').WikiPage[]) => string,
 *   tidy: (name: string) => string,
 *   headingOf: (path: string) => string,
 *   isNamedAfter: (title: string, path: string) => boolean,
 *   folderOf: (path: string) => string,
 * }} The function that says why a new page cannot have a name (empty when it can), the one that trims the spaces around
 *   each part of a name, the heading of a new page, whether a title is the file name of a path in words, and the
 *   folder of a path with its trailing / (empty at the top).
 */
export const useWikiPageName = () => ({ problem, tidy, headingOf, isNamedAfter, folderOf });
