import { Editor, Extension, Mark, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import { Table, TableKit, TableView, renderTableToMarkdown } from '@tiptap/extension-table';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Markdown } from '@tiptap/markdown';
import { useHints } from '@/composables/useHints.js';

const { HINT, LINE, hintStart, lineStart, hintText } = useHints();

// What the editor keeps exactly as written: a hint, or a checkbox written as text, such as the [ ] of a numbered
// list, which the Markdown writer would otherwise escape.
const KEPT = new RegExp(`${HINT.source}|^\\[[ xX]\\](?= )`, 'i');
const ONE_KEPT = /^\[[ xX]\]$/;

// Whether raw is exactly one hint or kept checkbox, so pasted markup cannot smuggle other Markdown into the body.
const isKept = (raw) => ONE_KEPT.test(raw) || HINT.exec(raw)?.[0] === raw;
const shown = (raw) => (raw.startsWith('[') ? raw : hintText(raw));

// A hint or a kept checkbox: an atom that shows its words greyed and saves back exactly what was written. A comment
// alone on its line is a paragraph holding one.
const Hint = Node.create({
  name: 'hint',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ raw: { default: '<!-- -->' } }),
  parseHTML: () => [
    { tag: 'span.editor-hint[data-raw]', getAttrs: (el) => (isKept(el.dataset.raw) ? { raw: el.dataset.raw } : false) },
  ],
  renderHTML: ({ node }) => ['span', { class: 'editor-hint', 'data-raw': node.attrs.raw }, shown(node.attrs.raw)],
  markdownTokenizer: {
    name: 'hint',
    level: 'inline',
    start: hintStart,
    tokenize(src) {
      const m = KEPT.exec(src);
      if (m) return { type: 'hint', raw: m[0] };
    },
  },
  parseMarkdown: (token) => ({ type: 'hint', attrs: { raw: token.raw } }),
  renderMarkdown: (node) => node.attrs.raw,
});

const HintLine = Extension.create({
  name: 'hintLine',
  markdownTokenizer: {
    name: 'hintLine',
    level: 'block',
    start: lineStart,
    tokenize(src) {
      const m = LINE.exec(src);
      if (m) return { type: 'hintLine', raw: m[0], text: m[1] };
    },
  },
  parseMarkdown: (token) => ({ type: 'paragraph', content: [{ type: 'hint', attrs: { raw: token.text } }] }),
});

// A copy of the parsed nodes with the mark on each text and each hint. The Markdown reader marks text alone, so a hint
// inside bold or italic would lose the mark and the writer would close the mark before it.
const markTextAndHints = (type, nodes, attrs) =>
  nodes.map((node) => {
    if (node.type === 'text' || node.type === 'hint') {
      return { ...node, marks: [...(node.marks || []), attrs ? { type, attrs } : { type }] };
    }
    return node.content ? { ...node, content: markTextAndHints(type, node.content, attrs) } : node;
  });

// Marks nothing in the editor. The Markdown writer closes the marks around an atom and opens them again after it, which
// would save **As a <specific role>** as **As a **<specific role>****, so a marked hint is written as a text node
// carrying this mark. A code mark keeps the writer from escaping the hint's angle brackets.
const HintText = Mark.create({ name: 'hintText', code: true });

const WORD = /[\p{L}\p{N}]/u;
const italicOf = (node) => node.marks?.find((mark) => mark.type === 'italic');
const textOf = (node) => (node.type === 'hint' ? node.attrs.raw : node.text || '');

// A copy of the inline nodes with each underscore italic run that touches a letter or digit given asterisks, since
// Markdown does not let an underscore open or close emphasis inside a word.
const withParsingDelimiters = (nodes) =>
  nodes.map((node, i) => {
    if (italicOf(node)?.attrs?.delimiter !== '_') return node;
    let first = i;
    while (first > 0 && italicOf(nodes[first - 1])) first--;
    let last = i;
    while (last < nodes.length - 1 && italicOf(nodes[last + 1])) last++;
    const before = first > 0 ? textOf(nodes[first - 1]).slice(-1) : '';
    const after = last < nodes.length - 1 ? textOf(nodes[last + 1]).slice(0, 1) : '';
    if (!WORD.test(before) && !WORD.test(after)) return node;
    return {
      ...node,
      marks: node.marks.map((mark) => (mark === italicOf(node) ? { ...mark, attrs: { delimiter: '*' } } : mark)),
    };
  });

// A copy of the document JSON with each marked hint as a text node, so the writer keeps the marks open across it.
const writtenAsText = (node) => {
  if (node.type === 'hint' && node.marks?.length) {
    return { type: 'text', text: node.attrs.raw, marks: [...node.marks, { type: 'hintText' }] };
  }
  return node.content ? { ...node, content: withParsingDelimiters(node.content).map(writtenAsText) } : node;
};

// Writes the Markdown of a document whose hints inside bold or italic keep their marks, in place of the writer's own
// handling of an atom, which splits the marks around it.
// It must come after Markdown in the extension list, since both set up in onBeforeCreate and the manager it reads
// exists only once Markdown has run.
const HintMarks = Extension.create({
  name: 'hintMarks',
  onBeforeCreate: ({ editor }) => {
    editor.getMarkdown = () => editor.markdown.serialize(writtenAsText(editor.getJSON()));
  },
});

// Bold that keeps its mark around a hint, such as the role of **As a <specific role>**.
const HintBold = Bold.extend({
  parseMarkdown: (token, helpers) => markTextAndHints('bold', helpers.parseInline(token.tokens || [])),
});

// Italic that saves back the delimiter it was written with, _like this_ or *like this*, and keeps its mark around a
// hint. Italic typed in the editor has no written delimiter and saves as asterisks.
const HintItalic = Italic.extend({
  addAttributes: () => ({ delimiter: { default: '*', rendered: false } }),
  parseMarkdown: (token, helpers) =>
    markTextAndHints('italic', helpers.parseInline(token.tokens || []), {
      delimiter: token.raw?.[0] === '_' ? '_' : '*',
    }),
  renderMarkdown: (node, h) => `${node.attrs.delimiter}${h.renderChildren(node)}${node.attrs.delimiter}`,
});

// The extensions of StarterKit with its Bold and Italic swapped in place for the ones that keep a hint, since the order
// of the marks decides how the writer nests them, such as **`code`**.
const starterKit = () =>
  StarterKit.config.addExtensions.call({ options: { link: { openOnClick: false } } }).map((extension) => {
    if (extension.name === 'bold') return HintBold;
    return extension.name === 'italic' ? HintItalic : extension;
  });

// Tiptap's table view, whose wrapper scrolls a wide table sideways. A browser makes such a wrapper a Tab stop, which
// would come between the text and the buttons after it. Tiptap calls it with new, which an arrow function refuses.
const ScrollingTableView = /** @type {typeof TableView} */ (
  /** @type {unknown} */ (
    function (node, cellMinWidth, view, attributes) {
      const tableView = new TableView(node, cellMinWidth, view, attributes);
      tableView.dom.tabIndex = -1;
      return tableView;
    }
  )
);

// Tiptap's table, written without the line breaks its writer puts before and after it, since the document writer
// already leaves a blank line between blocks. A list item puts its blocks on adjacent lines, where a table without its
// own line breaks would be read back as text or joined to the next quote, so a table anywhere in a list keeps them.
const TrimmedTable = Table.extend({
  renderMarkdown: (node, helpers, context) => {
    const markdown = renderTableToMarkdown(node, helpers);
    return context.level > 0 ? markdown : markdown.trim();
  },
});

const extensions = () => [
  ...starterKit(),
  TrimmedTable.configure({ View: ScrollingTableView }),
  TableKit.configure({ table: false }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Hint,
  HintLine,
  HintText,
  Markdown,
  HintMarks,
];

const trimEnd = (text) => text.replace(/\s+$/, '');

// An editor holding the Markdown text, mounted in element, or headless without one.
const createEditor = (text, element = null) => {
  return new Editor({ element, extensions: extensions(), content: text, contentType: 'markdown' });
};

// What the visual editor makes of body: the Markdown it would save if nothing were typed, and whether that differs
// from body once trailing whitespace is trimmed from both, which opens the body on the Markdown tab.
const fidelity = (body) => {
  const editor = createEditor(body);
  const serialized = editor.getMarkdown();
  editor.destroy();
  return { serialized, isMarkdownNeeded: trimEnd(serialized) !== trimEnd(body) };
};

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const SAFE = /^(https?|mailto):/i;
const RELATIVE = /^[/#.]/;

// The address to link to for what was typed, or null when it is not a web or email address. Only http, https and
// mailto addresses and relative ones pass, so a script address never reaches the file. An address without a scheme,
// a root, an anchor or a dot is a web address.
const linkAddress = (typed) => {
  const href = typed.trim();
  if (!href) return null;
  if (SCHEME.test(href)) return SAFE.test(href) ? href : null;
  return RELATIVE.test(href) ? href : `https://${href}`;
};

/**
 * Provides the visual editor of a Markdown text: TipTap, reading and writing Markdown. Only the Markdown editor and the
 * description load this file, and only through import(), so TipTap is built as a chunk of its own that the board's first load leaves
 * out.
 *
 * @returns {{
 *   createEditor: (text: string, element?: globalThis.HTMLElement | null) => import('@tiptap/core').Editor,
 *   fidelity: (body: string) => { serialized: string, isMarkdownNeeded: boolean },
 *   linkAddress: (typed: string) => string | null,
 * }} The function that makes an editor holding the Markdown text, mounted in the element or headless without one, the
 *   function that gives what the visual editor makes of a body (the Markdown it would save if nothing were typed, and
 *   whether that differs from the body once trailing whitespace is trimmed from both, which opens the body on the
 *   Markdown tab), and the function that gives the address to link to for what was typed, or null when it is not a web
 *   or email address (only http, https and mailto addresses and relative ones pass, so a script address never reaches
 *   the file, and an address without a scheme, a root, an anchor or a dot is a web address).
 */
export const useEditorKit = () => {
  return { createEditor, fidelity, linkAddress };
};
