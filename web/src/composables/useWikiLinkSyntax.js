// The double-bracket links of Markdown text, such as [[Name#heading|label]]: the marked extension that marks each one,
// and the reading of the text between its brackets.

// The ! is matched, escaped or not, so that brackets after it stay text, and before ( they are a Markdown link.
const LINK = /^(\\?!)?\[\[([^[\]\n]+)\]\](?!\()/;
const START = /!?\[\[/;
// A name that can be a ticket's code, which only the list of tickets can answer.
const CODE_SHAPED = /^[A-Za-z][A-Za-z0-9]*-\d+$/;

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ENTITIES[c]);

// The anchor of a heading: lower case, with only its letters, numbers, _ and -, and a - for each run of spaces.
const slug = (text) => {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s+/g, '-');
};

// Cuts a text at its first mark.
const cut = (text, mark) => {
  const at = text.indexOf(mark);
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 1)];
};

// The text between the brackets of a link, where \| stands for |.
const parse = (inner) => {
  const [target, label] = cut(inner.replaceAll('\\|', '|'), '|');
  const [name, heading] = cut(target, '#');
  return { name: name.trim(), heading: heading.trim(), anchor: slug(heading), label: label.trim() };
};

const isCodeShaped = (name) => CODE_SHAPED.test(name);

// Takes the links out of tokens, which leaves their brackets as text.
const unlink = (tokens) => {
  for (const token of tokens) {
    if (token.type === 'wikiLink') delete token.text;
    else if (token.tokens) unlink(token.tokens);
  }
};

// A span that holds the link's source as text, until the link is drawn in its place. In a Markdown link's text or an
// image's description the brackets are only text.
/** @type {import('marked').MarkedExtension} */
const markedWikiLinks = {
  extensions: [
    {
      name: 'wikiLink',
      level: 'inline',
      start: (src) => src.search(START),
      tokenizer(src) {
        const m = LINK.exec(src);
        if (!m) return;
        if (m[1]) return { type: 'wikiLink', raw: m[0] };
        const { name, anchor } = parse(m[2]);
        if (name.includes('/') || !(name || anchor)) return;
        return { type: 'wikiLink', raw: m[0], text: m[2] };
      },
      // The backslash of an escaped ! is Markdown's, so it is left out of the text.
      renderer: ({ raw, text }) =>
        text
          ? `<span data-wiki-link="${escapeHtml(text)}">${escapeHtml(raw)}</span>`
          : escapeHtml(raw.replace(/^\\/, '')),
    },
  ],
  walkTokens: (token) => {
    if (token.type === 'link' || token.type === 'image') unlink(token.tokens);
  },
};

/**
 * Provides what reading a double-bracket link needs.
 *
 * @returns {{
 *   markedWikiLinks: import('marked').MarkedExtension,
 *   parse: (inner: string) => { name: string, heading: string, anchor: string, label: string },
 *   slug: (text: string) => string,
 *   isCodeShaped: (name: string) => boolean,
 * }} The marked extension that renders each link as a span with its source in `data-wiki-link`, the function that reads
 *   the text between the brackets into the name, the heading as written, the heading's anchor and the label (each empty
 *   when not there), the function that gives the anchor of a heading, and the function that tells whether a name has
 *   the shape of a ticket's code.
 */
export const useWikiLinkSyntax = () => ({ markedWikiLinks, parse, slug, isCodeShaped });
