import { Editor, Extension, Mark, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import { TableKit } from '@tiptap/extension-table';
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

// A copy of the document JSON with each marked hint as a text node, so the writer keeps the marks open across it.
const writtenAsText = (node) => {
  if (node.type === 'hint' && node.marks?.length) {
    return { type: 'text', text: node.attrs.raw, marks: [...node.marks, { type: 'hintText' }] };
  }
  return node.content ? { ...node, content: node.content.map(writtenAsText) } : node;
};

// Writes the Markdown of a document whose hints inside bold or italic keep their marks, in place of the writer's own
// handling of an atom, which splits the marks around it.
const HintMarks = Extension.create({
  name: 'hintMarks',
  onBeforeCreate: ({ editor }) => {
    editor.getMarkdown = () => editor.storage.markdown.manager.serialize(writtenAsText(editor.getJSON()));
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

const extensions = () => [
  StarterKit.configure({ bold: false, italic: false, link: { openOnClick: false } }),
  HintBold,
  HintItalic,
  TableKit,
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
 * Provides the visual editor for a ticket's body: TipTap, reading and writing Markdown. Only the body editor loads
 * this file, and only through import(), so TipTap is built as a chunk of its own that the board's first load leaves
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
