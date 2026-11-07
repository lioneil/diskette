// The guidance a template writes into a ticket's Markdown: comments such as <!-- what should happen --> and
// placeholders such as <specific role>. The drawer and the editor show each as a greyed hint, and the editor saves it
// back exactly as written.

// HTML elements a ticket body may use as real markup. One written alone in angle brackets, opening, closing or self
// closing, is a tag and never a hint. Words that merely start with a tag name, such as <link or reference>, are.
const TAGS =
  'a abbr b blockquote br code dd del details div dl dt em h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre s small span strong sub summary sup table tbody td tfoot th thead tr u ul'.split(
    ' ',
  );

// A comment, and a placeholder: words in angle brackets, never an HTML tag, a URL or an email address.
const COMMENT = '<!--[\\s\\S]*?-->';
const PLACEHOLDER = `<(?![a-z][a-z0-9+.-]*:)(?!(?:${TAGS.join('|')})\\s*/?>)[a-z][^<>=@\\n]*>`;

// A hint at the start of the text, and a comment alone on its line. marked asks where the next one may start: a
// line comment only after a line break, so a comment inside a line never ends the paragraph before it.
const HINT = new RegExp(`^(?:${COMMENT}|${PLACEHOLDER})`, 'i');
const LINE = new RegExp(`^ {0,3}(${COMMENT})[ \\t]*(?:\\n+|$)`);
const NEXT_LINE = new RegExp(`\\n {0,3}${COMMENT}[ \\t]*(?:\\n|$)`);
const hintStart = (src) => src.indexOf('<');
const lineStart = (src) => {
  const i = src.search(NEXT_LINE);
  return i < 0 ? i : i + 1;
};

// The words of a hint, without its markers and the spaces around them.
const hintText = (raw) => (raw.startsWith('<!--') ? raw.slice(4, -3) : raw.slice(1, -1)).trim();

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const hintHtml = (raw) => `<span class="editor-hint">${hintText(raw).replace(/[&<>"]/g, (c) => ENTITIES[c])}</span>`;

// marked extensions that render each hint as a editor-hint span holding its words as escaped text. A comment alone on
// its line is a paragraph of its own.
const markedHints = [
  {
    name: 'hintLine',
    level: 'block',
    start: lineStart,
    tokenizer(src) {
      const m = LINE.exec(src);
      if (m) return { type: 'hintLine', raw: m[0], text: m[1] };
    },
    renderer: (token) => `<p>${hintHtml(token.text)}</p>\n`,
  },
  {
    name: 'hint',
    level: 'inline',
    start: hintStart,
    tokenizer(src) {
      const m = HINT.exec(src);
      if (m) return { type: 'hint', raw: m[0] };
    },
    renderer: (token) => hintHtml(token.raw),
  },
];

/**
 * Provides the guidance a template writes into a ticket's Markdown: comments such as <!-- what should happen --> and
 * placeholders such as <specific role>. The drawer and the editor show each as a greyed hint, and the editor saves it
 * back exactly as written.
 *
 * @returns {{
 *   HINT: RegExp,
 *   LINE: RegExp,
 *   hintStart: (src: string) => number,
 *   lineStart: (src: string) => number,
 *   hintText: (raw: string) => string,
 *   markedHints: import('marked').TokenizerAndRendererExtension[],
 * }} The pattern of a hint at the start of the text, the pattern of a comment alone on its line, the function that
 *   returns where the next hint may start in a text (-1 when none), the function that returns where the next comment
 *   alone on its line starts (-1 when none), the function that returns the words of a hint without its markers, and the
 *   marked extensions that render each hint as a editor-hint span.
 */
export const useHints = () => {
  return { HINT, LINE, hintStart, lineStart, hintText, markedHints };
};
