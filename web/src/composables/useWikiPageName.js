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

// The heading a new page starts with: the last part of its path, in words, with a capital first letter.
const headingOf = (path) => {
  const last = path.split('/').at(-1);
  const words = last.replace(/[-_]+/g, ' ').trim() || last;
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// The folder of a path with its trailing /, empty for a path at the top.
const folderOf = (path) => path.slice(0, path.lastIndexOf('/') + 1);

// The two pages that frame the others are named for what they are.
const FRAMES = { sidebar: 'Sidebar', footer: 'Footer' };

// What a list of pages calls one.
const nameOf = (path, title) => FRAMES[path] ?? title;

/**
 * The rules of a wiki page's name, its heading and its folder.
 *
 * @returns {{
 *   problem: (name: string, pages: import('@/api/wiki.js').WikiPage[]) => string,
 *   tidy: (name: string) => string,
 *   headingOf: (path: string) => string,
 *   folderOf: (path: string) => string,
 *   nameOf: (path: string, title: string) => string,
 * }} The function that says why a new page cannot have a name (empty when it can), the one that trims the spaces around
 *   each part of a name, the heading of a new page, the folder of a path with its trailing / (empty at the top), and the
 *   name a list shows for a page: its title, or "Sidebar" or "Footer" for those two.
 */
export const useWikiPageName = () => ({ problem, tidy, headingOf, folderOf, nameOf });
