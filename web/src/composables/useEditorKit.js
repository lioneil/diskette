import { Editor, Extension, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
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

const extensions = () => [
  StarterKit.configure({ link: { openOnClick: false } }),
  TableKit,
  TaskList,
  TaskItem.configure({ nested: true }),
  Hint,
  HintLine,
  Markdown,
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
