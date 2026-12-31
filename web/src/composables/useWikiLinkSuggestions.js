import { useWikiLinkResolver } from '@/composables/useWikiLinkResolver.js';
import { useWikiLinkSyntax } from '@/composables/useWikiLinkSyntax.js';
import { useWikiPageName } from '@/composables/useWikiPageName.js';

// [[ with no ! or backslash before it, and the letters of a name after it.
const TYPED = /(?:^|[^!\\])\[\[([^[\]|#\n]*)$/;
const UNLISTED = new Set(['sidebar', 'footer']);
const MOST = 50;
// What a name between double brackets cannot hold, and what a label there cannot.
const NOT_IN_A_NAME = /[[\]/\\\r\n]/;
const NOT_IN_A_LABEL = /[[\]\r\n]/;
const BRACKETED = /\[\[[^[\]\n]*\]\]/g;
// What would change the text of a Markdown link, or end it.
const MARKDOWN = /[\\`*_[\]<>|&~]/g;
// What a word goes on from: a letter, a mark or a digit at the end of the text before a match.
const IN_A_WORD = /[\p{L}\p{M}\p{N}]$/u;
// The rank of a text that does not match.
const NO_MATCH = 3;

const { parse, isCodeShaped } = useWikiLinkSyntax();
const { resolve } = useWikiLinkResolver();
const { folderOf } = useWikiPageName();

// The dotted capital I is typed as i here: lowered, it takes two characters, and would match no key.
const typedAfterBrackets = (before) => TYPED.exec(before)?.[1].replaceAll('\u0130', 'i') ?? null;

// Each character keeps its place, so a match in the key marks the same letters of the text. The dotted capital I is the
// one letter whose lower case is longer.
const keyOf = (text) => text.replaceAll('\u0130', 'i').toLowerCase().replaceAll(' ', '-');

// Where the key is in a text: at its start, at the start of a word, anywhere else, or nowhere.
const rankIn = (key, text) => {
  const whole = keyOf(text);
  let at = whole.indexOf(key);
  if (at <= 0) return at < 0 ? NO_MATCH : 0;
  // An earlier match can be in the middle of a word, so each one is looked at.
  for (; at >= 0; at = whole.indexOf(key, at + 1)) if (!IN_A_WORD.test(whole.slice(0, at))) return 1;
  return 2;
};

// The wiki's page a file is, empty for a file outside the wiki.
const pageOf = (path) => /^docs\/wiki\/(.+)\.md$/.exec(path)?.[1] ?? '';
const fileOf = (page) => page.slice(folderOf(page).length);
const byText = (a, b) => (a < b ? -1 : Number(a > b));
const numberOf = (code) => Number(code.slice(code.lastIndexOf('-') + 1));

// The items of one kind that match, sorted and cut to the most the list shows.
const matching = (kind, entries, order) =>
  entries
    .filter((entry) => entry.rank < NO_MATCH)
    .sort((a, b) => a.rank - b.rank || order(a, b))
    .slice(0, MOST)
    .map(({ title, detail }) => ({ code: `${kind}:${detail}`, kind, title, detail }));

const find = (word, pages, tickets, path) => {
  const key = keyOf(word);
  const rankOf = (...texts) => Math.min(...texts.map((text) => rankIn(key, text)));
  // With no letters typed the pages are in path order, wherever the writing is.
  const from = key ? pageOf(path) : '';
  const away = (page) => Number(Boolean(from) && folderOf(page) !== folderOf(from));

  const foundPages = pages
    .filter((page) => !UNLISTED.has(page.path))
    .map(({ title, path: detail }) => ({ title, detail, rank: rankOf(title, fileOf(detail), detail) }));
  const foundTickets = [...tickets].map(([detail, title]) => ({ title, detail, rank: rankOf(detail, title) }));

  return [
    ...matching('page', foundPages, (a, b) => away(a.detail) - away(b.detail) || byText(a.detail, b.detail)),
    ...matching(
      'ticket',
      foundTickets,
      (a, b) => numberOf(b.detail) - numberOf(a.detail) || byText(a.detail, b.detail),
    ),
  ];
};

// The relative address of a page's file from the folder of the file at from.
const addressOf = (page, from) => {
  const folders = folderOf(from).split('/').slice(0, -1);
  const target = `docs/wiki/${page}.md`.split('/');
  let shared = 0;
  while (shared < folders.length && shared < target.length - 1 && folders[shared] === target[shared]) shared++;
  const encode = (part) => encodeURIComponent(part).replaceAll('(', '%28').replaceAll(')', '%29');
  return [...folders.slice(shared).map(() => '..'), ...target.slice(shared).map(encode)].join('/');
};

const write = (item, pages, tickets, path, { isSource, before, after }) => {
  if (item.kind === 'ticket') return { text: `[[${item.detail}]]` };
  const { title, detail } = item;
  const paths = pages.map((page) => page.path);
  const opens = (name) => {
    if (NOT_IN_A_NAME.test(name) || parse(name).name !== name) return false;
    // Until the titles load, a name shaped like a code may be a ticket's, which would win over the page.
    const isTicket = (code) => (tickets ? tickets.has(code) : isCodeShaped(code));
    const found = resolve(name, pageOf(path), paths, [], isTicket);
    return found.kind === 'page' && found.page === detail;
  };
  if (opens(title)) return { text: `[[${title}]]` };

  const file = fileOf(detail);
  if (opens(file)) {
    if (NOT_IN_A_LABEL.test(title)) return { text: `[[${file}]]` };
    // A pipe in a table row of the source would end the cell.
    const line = `${before.slice(before.lastIndexOf('\n') + 1)}${after.split('\n', 1)[0]}`;
    const inner = `${file}|${title}`;
    const isRow = isSource && line.replace(BRACKETED, '').includes('|');
    return { text: `[[${isRow ? inner.replace(/(?<!\\)\|/g, '\\|') : inner}]]` };
  }

  const text = title.replace(/[\r\n]+/g, ' ');
  const href = addressOf(detail, path);
  return isSource ? { text: `[${text.replace(MARKDOWN, '\\$&')}](${href})` } : { text, href };
};

/**
 * One row of the list of pages and tickets.
 *
 * @typedef {object} Item
 * @property {string} code - The kind, a colon and the detail, which tells the item from every other.
 * @property {'page' | 'ticket'} kind - What the item opens.
 * @property {string} title - The page's or the ticket's title.
 * @property {string} detail - The page's path under docs/wiki without .md, or the ticket's code.
 */

/**
 * The rules of the list that opens on [[: what opens it, which pages and tickets match and in what order, and the text
 * of a pick.
 *
 * @returns {{
 *   typedAfterBrackets: (before: string) => string | null,
 *   keyOf: (text: string) => string,
 *   find: (word: string, pages: import('@/api/wiki.js').WikiPage[], tickets: Map<string, string>, path: string) =>
 *     Item[],
 *   write: (item: Item, pages: import('@/api/wiki.js').WikiPage[], tickets: Map<string, string> | null, path: string,
 *     place: { isSource: boolean, before: string, after: string }) => { text: string, href?: string },
 * }} The function that gives the letters typed after [[ at the end of the text before the cursor, with a dotted capital
 *   I as i, or null when the list does not open there; the function that gives the form a text is compared in, as long
 *   as the text; the function that gives the pages and then the tickets that match a word; and the function that gives
 *   the text a pick writes, with the address it links to on the Visual tab when it is a Markdown link. `tickets` holds
 *   every ticket's title by its code (null, for a pick, until they have loaded), `path` is the project-relative path of
 *   the file being written, and `place` says whether the text is written as Markdown source and what is on each side of
 *   what the pick replaces.
 */
export const useWikiLinkSuggestions = () => ({ typedAfterBrackets, keyOf, find, write });
