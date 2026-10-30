// The guidance a template writes into a ticket's Markdown: comments such as <!-- what should happen --> and
// placeholders such as <specific role>. The drawer and the editor show each as a greyed hint, and the editor saves it
// back exactly as written.

// A comment, and a placeholder: words in angle brackets, never a bare inline HTML tag, a URL or an email address.
const COMMENT = '<!--[\\s\\S]*?-->';
const PLACEHOLDER =
  '<(?![a-z][a-z0-9+.-]*:)(?!(?:b|i|u|s|em|strong|code|kbd|sub|sup|mark|small|del|ins|span|br)>)[a-z][^<>=@\\n]*>';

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
const hintHtml = (raw) => `<span class="dk-hint">${hintText(raw).replace(/[&<>"]/g, (c) => ENTITIES[c])}</span>`;

// marked extensions that render each hint as a dk-hint span holding its words as escaped text. A comment alone on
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

export function useHints() {
  return { HINT, LINE, hintStart, lineStart, hintText, markedHints };
}
