import { shallowReactive } from 'vue';
import { Marked } from 'marked';
import { Editor, Extension, Mark, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import { Table, TableKit, TableView, renderTableToMarkdown } from '@tiptap/extension-table';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Markdown } from '@tiptap/markdown';
import { closeHistory, isHistoryTransaction } from '@tiptap/pm/history';
import { GapCursor } from '@tiptap/pm/gapcursor';
import { Plugin, PluginKey, Selection, TextSelection } from '@tiptap/pm/state';
import { ReplaceStep } from '@tiptap/pm/transform';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { useHints } from '@/composables/useHints.js';
import { useImageAlt } from '@/composables/useImageAlt.js';
import { useMarkdownSource } from '@/composables/useMarkdownSource.js';
import { useMentions } from '@/composables/useMentions.js';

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

// A numbered list item that holds a checkbox written as text, which the reader takes off the item's text.
const Checkbox = Extension.create({
  name: 'checkbox',
  markdownTokenName: 'checkbox',
  parseMarkdown: (token) => [
    { type: 'hint', attrs: { raw: token.raw.trim() } },
    { type: 'text', text: ' ' },
  ],
});

// A double-bracket link with the ! and backslashes before it, which decide whether it is one, or brackets the writer
// escaped in any mix, such as \[\[Name\]\]. Before ( it is a Markdown link, and before [ escaped brackets can be the
// text of a reference link, as in [\[1\]][1].
const WIKI_LINK = /[\\!]*(?:\[\[[^[\]\n]+\]\](?!\()|\[\\?\[[^[\]\n]+\]\\?\](?!\(|\[(?!\[)))/;
const WIKI_LINK_AHEAD = new RegExp(`^${WIKI_LINK.source}`);
// The ] after a link stay unescaped with it: in [see [[Name]]](x.md), an escaped one would make [[Name]\](x.md) a link
// to x.md.
const WIKI_LINKS = new RegExp(`(${WIKI_LINK.source}\\]*)`);
// A link whose pipe has no backslash, which ends a cell of a table row.
const SPLIT_LINK = /\[\[[^[\]\n]*(?<!\\)\|[^[\]\n]*\]\]/;

// A double-bracket link read as ordinary text, so its backslashes stay in the document.
const WikiLinkText = Extension.create({
  name: 'wikiLinkText',
  markdownTokenizer: {
    name: 'wikiLinkText',
    level: 'inline',
    start: (src) => src.search(WIKI_LINK),
    tokenize(src) {
      const m = WIKI_LINK_AHEAD.exec(src);
      if (m) return { type: 'wikiLinkText', raw: m[0] };
    },
  },
  parseMarkdown: (token) => ({ type: 'text', text: token.raw }),
});

// A run of HTML tags in a line. An address in angle brackets is none, since no colon or @ follows a tag's name.
const ATTRIBUTE = `\\s+[a-z_:][\\w:.-]*(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'=<>\`]+))?`;
const TAG_RUN = new RegExp(`^(?:</?[a-z][a-z0-9-]*(?:${ATTRIBUTE})*\\s*/?>)+`, 'i');

// The atoms that show HTML tags and front matter as their dimmed source and save exactly that: one in a line and one that
// is a block. Markdown between an opening and a closing tag is read as usual, so it stays editable. read holds the
// sources the editor has read from Markdown, and only those come back from HTML, so copy and paste within the editor
// keeps an atom while pasted markup never makes a new one.
const markupNodes = (read) => {
  const shared = {
    atom: true,
    addAttributes: () => ({ raw: { default: '', parseHTML: (el) => el.dataset.markup } }),
    renderMarkdown: (node) => node.attrs.raw,
  };
  const rule = (tag) => [{ tag, priority: 60, getAttrs: (el) => (read.has(el.dataset.markup) ? {} : false) }];
  // The source keeps its line breaks, such as those of front matter.
  /** @returns {[string, Record<string, string>, string]} The element that shows raw. */
  const drawn = (tag, raw) => [tag, { class: 'editor-hint', 'data-markup': raw, style: 'white-space: pre-wrap' }, raw];
  const made = (type, raw) => {
    read.add(raw);
    return { type, attrs: { raw } };
  };

  return [
    Node.create({
      ...shared,
      name: 'markupInline',
      group: 'inline',
      inline: true,
      // A selected tag shows no mark of it, and Backspace would remove it.
      selectable: false,
      parseHTML: () => rule('span[data-markup]'),
      renderHTML: ({ node }) => drawn('span', node.attrs.raw),
      markdownTokenizer: {
        name: 'markupInline',
        level: 'inline',
        start: (src) => src.search(/<\/?[a-z]/i),
        tokenize(src) {
          // A placeholder of a template is a hint.
          const m = !KEPT.test(src) && TAG_RUN.exec(src);
          if (m) return { type: 'markupInline', raw: m[0] };
        },
      },
      parseMarkdown: (token) => made('markupInline', token.raw),
    }),
    // Never selected, so the cursor does not open on front matter, where typing would replace it.
    Node.create({
      ...shared,
      name: 'markup',
      group: 'block',
      selectable: false,
      parseHTML: () => rule('p[data-markup]'),
      renderHTML: ({ node }) => drawn('p', node.attrs.raw),
      markdownTokenName: 'html',
      parseMarkdown: (token) => made('markup', token.raw.replace(/\s+$/, '')),
    }),
  ];
};

const isMarkup = (node) => node?.type.name === 'markup' || node?.type.name === 'markupInline';
const isFrontMatter = (node) => node?.type.name === 'markup' && node.attrs.raw.startsWith('---');

const markupCount = (doc) => {
  let count = 0;
  doc.descendants((node) => {
    if (isMarkup(node)) count++;
  });
  return count;
};

// Whether a change leaves front matter and HTML tags where they are: a deletion from a cursor removes none of them, and
// nothing goes above front matter. A selection that holds one is removed with it, since the writer chose it.
const keepsMarkup = (/** @type {import('@tiptap/pm/state').Transaction} */ tr, state) => {
  const hasFrontMatter = isFrontMatter(state.doc.firstChild);
  if (hasFrontMatter && tr.selection instanceof GapCursor && tr.selection.from === 0) return false;
  if (!tr.docChanged || isHistoryTransaction(tr)) return true;
  // A text set over the whole document, as from the Markdown source, is no edit beside them.
  const size = state.doc.content.size;
  if (tr.steps.some((step) => step instanceof ReplaceStep && step.from === 0 && step.to === size)) return true;
  if (hasFrontMatter && !isFrontMatter(tr.doc.firstChild) && tr.doc.content.content.some(isFrontMatter)) return false;
  return !state.selection.empty || markupCount(tr.doc) >= markupCount(state.doc);
};

// Backspace or Delete on an empty line beside a tag removes the line, where the editor would remove the tag.
const removeEmptyLine = (/** @type {import('@tiptap/pm/view').EditorView} */ view, event) => {
  const { $from, empty } = view.state.selection;
  const step = { Backspace: -1, Delete: 1 }[event.key];
  if (!step || !empty || $from.parent.type.name !== 'paragraph' || $from.parent.content.size) return false;
  if ($from.node(-1).maybeChild($from.index(-1) + step)?.type.name !== 'markup') return false;
  const tr = view.state.tr.delete($from.before(), $from.after());
  const at = tr.doc.resolve($from.before());
  const next = Selection.findFrom(at, step, true) ?? Selection.findFrom(at, -step, true);
  // With no other line to go to, the empty one stays.
  if (next) view.dispatch(tr.setSelection(next).scrollIntoView());
  return true;
};

// Its priority puts its key handler before the editor's own, which would take the tag first.
const MarkupGuard = Extension.create({
  name: 'markupGuard',
  priority: 1000,
  addProseMirrorPlugins: () => [
    new Plugin({ filterTransaction: keepsMarkup, props: { handleKeyDown: removeEmptyLine } }),
  ],
});

// The index of the bracket that closes the description of an image written as raw, past escaped and nested brackets.
const labelEnd = (raw) => {
  let depth = 0;
  for (let i = 2; i < raw.length; i++) {
    if (raw[i] === '\\') i++;
    else if (raw[i] === '[') depth++;
    else if (raw[i] === ']') {
      if (!depth) return i;
      depth--;
    }
  }
  return raw.length;
};

const ESCAPE = /\\([!-/:-@[-`{-~])/g;
const { escapeAlt } = useImageAlt();

// The description of an image written as raw, without its backslash escapes.
const description = (raw) => raw.slice(2, labelEnd(raw)).replace(ESCAPE, '$1');

// The Markdown of an image. One read from a file with its address in it is written as it was, and a changed description
// replaces only the words between its brackets, so the address and the title keep the way they were written. A reference
// image, whose address is in a definition the writer drops, and one copied within the editor are built from their parts.
const imageMarkdown = (/** @type {import('@tiptap/pm/model').Attrs} */ { src, alt, title, raw }) => {
  const rest = raw?.slice(labelEnd(raw));
  const isInline = !!rest?.startsWith('](');
  if (isInline && description(raw) === alt) return raw;
  const label = `![${escapeAlt(alt)}`;
  if (isInline) return `${label}${rest}`;
  const address = /[\s()<>]/.test(src) ? `<${src.replace(/[<>\\\n]/g, encodeURIComponent)}>` : src;
  const titled = title ? ` "${title.replace(/["\\]/g, '\\$&')}"` : '';
  return `${label}](${address}${titled})`;
};

// An image in a line of text: an atom that saves back as it was written. The img it draws takes its URL from resolve
// and keeps the source as written in data-source. Only such an img is read back, so copy and paste within the editor
// keeps an image while one of a pasted web page stays out of the text. In a mounted editor each image is added to
// mounted while it is drawn, with the elements its owner draws the description and the Remove button in.
const imageNode = (resolve, mounted) => {
  let count = 0;
  // The attributes of the img that shows the node. An img with an empty src would load the page itself, so a source
  // that is not loaded leaves it out.
  const shownImage = (/** @type {import('@tiptap/pm/model').Attrs} */ { src, alt, title }) => ({
    src: resolve(src) || null,
    alt,
    title,
    draggable: 'false',
    'data-source': src,
  });

  return Node.create({
    name: 'image',
    group: 'inline',
    inline: true,
    atom: true,
    draggable: false,
    addAttributes: () => ({
      src: { default: '', parseHTML: (el) => el.dataset.source },
      alt: { default: '', parseHTML: (el) => el.getAttribute('alt') ?? '' },
      title: { default: null },
      // Never read from HTML, so pasted markup cannot smuggle other Markdown into the body.
      raw: { default: null, parseHTML: () => null },
    }),
    parseHTML: () => [{ tag: 'img[data-source]' }],
    renderHTML: ({ node }) => ['img', shownImage(node.attrs)],
    // The img says it is selected with an attribute, since the editor's scoped styles name only their own classes. The
    // view is updated in place, so a field drawn in it keeps the focus and the caret while the description changes.
    addNodeView:
      () =>
      ({ node, getPos }) => {
        const dom = document.createElement('span');
        dom.className = 'markdown-editor-figure';
        dom.dataset.component = 'MarkdownEditorImage';
        // The element under the image comes first and the style draws it last, so Tab reaches the field before the
        // button over the image.
        const below = dom.appendChild(document.createElement('span'));
        const frame = dom.appendChild(document.createElement('span'));
        frame.className = 'markdown-editor-figure-frame';
        frame.dataset.imageFrame = '';
        const img = frame.appendChild(document.createElement('img'));
        const corner = frame.appendChild(document.createElement('span'));
        const image = shallowReactive({
          key: ++count,
          dom,
          below,
          corner,
          getPos,
          alt: '',
          opened: '',
          isSelected: false,
        });
        const show = (/** @type {import('@tiptap/pm/model').Attrs} */ attrs) => {
          for (const [name, value] of Object.entries(shownImage(attrs))) {
            if (value === null) img.removeAttribute(name);
            else img.setAttribute(name, value);
          }
          image.alt = attrs.alt;
        };
        show(node.attrs);
        mounted?.add(image);
        return {
          dom,
          update: (next) => {
            if (next.type.name !== 'image') return false;
            show(next.attrs);
            return true;
          },
          selectNode: () => {
            img.setAttribute('data-selected', '');
            if (!image.isSelected) image.opened = image.alt;
            image.isSelected = true;
          },
          deselectNode: () => {
            img.removeAttribute('data-selected');
            image.isSelected = false;
          },
          // What happens in the owner's elements is not the editor's: typing, pasting and undoing in the field act on
          // the field.
          stopEvent: (e) =>
            below.contains(/** @type {globalThis.Node} */ (e.target)) ||
            corner.contains(/** @type {globalThis.Node} */ (e.target)),
          ignoreMutation: (mutation) => mutation.type !== 'selection' || below.contains(mutation.target),
          destroy: () => mounted?.delete(image),
        };
      },
    parseMarkdown: (token) => ({
      type: 'image',
      attrs: { src: token.href, alt: description(token.raw), title: token.title || null, raw: token.raw },
    }),
    renderMarkdown: (node) => imageMarkdown(node.attrs),
  });
};

const SENDING = new PluginKey('sendingImage');

// The row that stands where an image being sent will go: an element of the editor component's, drawn as a widget, so it
// is never part of the text or of the undo history and edits around it move it.
const SendingImage = Extension.create({
  name: 'sendingImage',
  addProseMirrorPlugins: () => [
    new Plugin({
      key: SENDING,
      state: {
        init: () => null,
        apply: (tr, row) => {
          const set = tr.getMeta(SENDING);
          if (set !== undefined) return set;
          if (!row) return row;
          // A row whose surroundings were all replaced goes to the cursor.
          const { pos, deletedAcross } = tr.mapping.mapResult(row.pos, -1);
          return { element: row.element, pos: deletedAcross ? tr.selection.to : pos };
        },
      },
      props: {
        decorations: (state) => {
          const row = SENDING.getState(state);
          if (!row) return null;
          // On the left of the cursor, so what is typed meanwhile goes behind the image.
          const widget = Decoration.widget(row.pos, row.element, { side: -1, key: 'sending-image' });
          return DecorationSet.create(state.doc, [widget]);
        },
      },
    }),
  ],
  // TipTap's types list only the commands it ships.
  addCommands: () =>
    /** @type {Partial<import('@tiptap/core').RawCommands>} */ (
      /** @type {unknown} */ ({
        showSendingRow:
          (element) =>
          ({ tr }) =>
            !!tr.setMeta(SENDING, { element, pos: tr.selection.to }).setMeta('addToHistory', false),
        hideSendingRow:
          () =>
          ({ tr }) =>
            !!tr.setMeta(SENDING, null).setMeta('addToHistory', false),
        // Puts an image where the row is, or at the cursor without one, as a step of its own in the undo history. The row
        // then stands behind it, for the next file.
        insertSentImage:
          (attrs) =>
          ({ tr, state, view }) => {
            const row = SENDING.getState(view.state);
            const pos = row?.pos ?? tr.selection.to;
            const { selection } = tr;
            // A selected image whose description is being typed keeps its selection, or the field would close.
            const isDescribed = !!document.activeElement?.closest('[data-component="MarkdownEditorImage"]');
            const isAtCursor = selection.to === pos && !isDescribed;
            const image = state.schema.nodes.image.create(attrs);
            const $pos = tr.doc.resolve(pos);
            // A code block, or a place between blocks, holds no image, so the image gets a paragraph of its own there.
            const isInLine = $pos.parent.canReplaceWith($pos.index(), $pos.index(), image.type);
            const at = isInLine || !$pos.parent.inlineContent ? pos : $pos.after();
            tr.insert(at, isInLine ? image : state.schema.nodes.paragraph.create(null, image));
            const behind = at + (isInLine ? 1 : 2);
            if (isAtCursor) tr.setSelection(TextSelection.create(tr.doc, behind));
            if (row) tr.setMeta(SENDING, { element: row.element, pos: behind });
            return !!closeHistory(tr);
          },
        // Keeps what is typed next out of the undo step of the image.
        endImageStep:
          () =>
          ({ tr }) =>
            !!closeHistory(tr),
      })
    ),
});

const MENTIONS = new PluginKey('mentions');
const { mentionsIn } = useMentions();

// The text of an inline node as the mentions of its block are read: code reads as spaces, as the server leaves it out.
const mentionable = (node) => {
  if (node.type.name === 'hardBreak') return '\n';
  const isRead = node.isText && !node.marks.some((mark) => mark.type.spec.code);
  return isRead ? node.text : ' '.repeat(node.nodeSize);
};

// A decoration on each mention of a teammate outside code.
const mentionDecorations = (doc, handles) => {
  const found = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    if (node.type.spec.code) return false;
    let text = '';
    node.forEach((child) => (text += mentionable(child)));
    for (const { from, to } of mentionsIn(text, handles)) {
      found.push(Decoration.inline(pos + 1 + from, pos + 1 + to, { class: 'markdown-editor-handle' }));
    }
    return false;
  });
  return DecorationSet.create(doc, found);
};

// The text a change typed at the cursor, empty for a deletion there, or null for a change that is not typing: a paste,
// a drop, an undo, a change that wraps or marks the text, or one that leaves the cursor somewhere else.
const typedText = (transaction) => {
  const { steps } = transaction;
  const isMoved = transaction.getMeta('paste') || ['paste', 'drop'].includes(transaction.getMeta('uiEvent'));
  if (isMoved || transaction.getMeta('addToHistory') === false || isHistoryTransaction(transaction)) return null;
  if (!steps.length || !steps.every((step) => step instanceof ReplaceStep)) return null;
  const last = /** @type {ReplaceStep} */ (steps.at(-1));
  if (last.from + last.slice.size !== transaction.selection.from) return null;
  return steps
    .map((step) => {
      const { content } = /** @type {ReplaceStep} */ (step).slice;
      return content.textBetween(0, content.size);
    })
    .join('');
};

// The color of a teammate's mention, a decoration so it is never part of the saved text, and the commands of the lists
// that write at the cursor.
const mentionsExtension = (handles) =>
  Extension.create({
    name: 'mentions',
    addStorage: () => ({ typedText }),
    addProseMirrorPlugins: () => [
      new Plugin({
        key: MENTIONS,
        state: {
          init: (config, state) => mentionDecorations(state.doc, handles()),
          apply: (tr, found, before, state) =>
            tr.docChanged || tr.getMeta(MENTIONS) ? mentionDecorations(state.doc, handles()) : found,
        },
        props: { decorations: (state) => MENTIONS.getState(state) },
      }),
    ],
    addCommands: () =>
      /** @type {Partial<import('@tiptap/core').RawCommands>} */ (
        /** @type {unknown} */ ({
          // A step of its own, so Undo brings back what was typed.
          insertSuggestion:
            (range, text, href) =>
            ({ tr, state }) => {
              closeHistory(tr);
              if (!href) return !!tr.insertText(text, range.from, range.to).scrollIntoView();
              const { link } = state.schema.marks;
              const across = tr.doc.resolve(range.from).marksAcross(tr.doc.resolve(range.to));
              const marks = link.removeFromSet(across ?? []);
              tr.replaceWith(range.from, range.to, state.schema.text(text, link.create({ href }).addToSet(marks)));
              tr.setSelection(TextSelection.create(tr.doc, range.from + text.length));
              // A link mark takes what is typed at its end, so the next letter is given the marks without it.
              return !!tr.setStoredMarks(marks).scrollIntoView();
            },
          endSuggestionStep:
            () =>
            ({ tr }) =>
              !!closeHistory(tr),
          paintMentions:
            () =>
            ({ tr }) =>
              !!tr.setMeta(MENTIONS, true).setMeta('addToHistory', false),
        })
      ),
  });

// Tiptap's paragraph reads a lone image as a block of its own, which an image in a line of text cannot be, so a lone
// image stays in its paragraph.
const withImageInLine = (paragraph) =>
  paragraph.extend({
    parseMarkdown: (token, helpers) => {
      if (token.tokens?.length === 1 && token.tokens[0].type === 'image') {
        return helpers.createNode('paragraph', undefined, helpers.parseInline(token.tokens));
      }
      return paragraph.config.parseMarkdown(token, helpers);
    },
  });

// The inline atoms the Markdown writer would split a mark around.
const ATOMS = ['hint', 'image', 'markupInline'];

// A copy of the parsed nodes with the mark on each text, hint and image. The Markdown reader marks text alone, so an
// atom inside bold or italic would lose the mark and the writer would close the mark before it.
const markTextAndAtoms = (type, nodes, attrs) =>
  nodes.map((node) => {
    if (node.type === 'text' || ATOMS.includes(node.type)) {
      return { ...node, marks: [...(node.marks || []), attrs ? { type, attrs } : { type }] };
    }
    return node.content ? { ...node, content: markTextAndAtoms(type, node.content, attrs) } : node;
  });

// Marks nothing in the editor. The Markdown writer closes the marks around an atom and opens them again after it, which
// would save **As a <specific role>** as **As a **<specific role>****, so a marked hint or image is written as a text
// node carrying this mark. A code mark keeps the writer from escaping the hint's angle brackets.
const HintText = Mark.create({ name: 'hintText', code: true });

const WORD = /[\p{L}\p{N}]/u;
const italicOf = (node) => node.marks?.find((mark) => mark.type === 'italic');
const textOf = (node) => node.attrs?.raw ?? (node.text || '');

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

// The shortest run of backticks, at least `least` long, that the text of a code span or block does not hold.
const fenceFor = (text, least) => {
  const runs = new Set(text.match(/`+/g)?.map((run) => run.length));
  let length = least;
  while (runs.has(length)) length++;
  return '`'.repeat(length);
};

// A code span that starts or ends with a space, written whole, since the writer would move the space out of it.
const spacedCode = (node) => {
  const { text } = node;
  const isPadded = /^`|`$/.test(text) || (text.startsWith(' ') && text.endsWith(' '));
  const pad = isPadded ? ' ' : '';
  const fence = fenceFor(text, 1);
  const marks = [...node.marks.filter((mark) => mark.type !== 'code'), { type: 'hintText' }];
  return { type: 'text', text: `${fence}${pad}${text}${pad}${fence}`, marks };
};

const ALERT = /^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i;

// A blockquote whose alert marker, such as [!NOTE], is a text node of its own that the writer does not escape.
const withAlert = (quote) => {
  const [first, ...rest] = quote.content ?? [];
  const [start, ...others] = first?.content ?? [];
  const marker = first?.type === 'paragraph' && !start?.marks?.length && ALERT.exec(start?.text ?? '')?.[0];
  if (!marker) return quote;
  const after = start.text.slice(marker.length);
  const content = [{ type: 'text', text: marker, marks: [{ type: 'hintText' }] }];
  if (after) content.push({ ...start, text: after });
  return { ...quote, content: [{ ...first, content: [...content, ...others] }, ...rest] };
};

const isSpacedCode = (node) =>
  node.type === 'text' && !!node.marks?.some((mark) => mark.type === 'code') && /^ | $/.test(node.text);

// A copy of the inline nodes with each text that starts a line of the saved text marked, since only there does a >
// start a quote.
const withLineStarts = (nodes) =>
  nodes.map((node, i) => {
    const before = nodes[i - 1];
    const isStart = !before || before.type === 'hardBreak' || !!before.text?.endsWith('\n');
    return node.type === 'text' && isStart ? { ...node, startsLine: true } : node;
  });

const linkOf = (node) => node?.marks?.find((mark) => mark.type === 'link');
const PUNCTUATION = /[.,:;!?'"]+$/;

// The address of that autolink that text starts with, or an empty string. What is typed at the end of a link becomes
// part of it, so words and punctuation may follow the address.
const addressIn = (text, form, prefix, target) => {
  const [chunk] = /^\S*/.exec(text);
  const isAngle = form === 'angle';
  let address = chunk;
  if (!isAngle) address = source.inlineTokens(chunk)[0]?.raw ?? '';
  else if (prefix + chunk !== target) address = chunk.replace(PUNCTUATION, '');
  const written = isAngle ? `<${address}>` : address;
  const [token, ...rest] = source.inlineTokens(written);
  const isSame = !rest.length && token?.type === 'link' && token.raw === written && token.href === prefix + address;
  return isSame ? address : '';
};

// The nodes of one link that was read from an address alone, with its target following the address in its text and the
// text after the address taken out of the link. With isAlone, an address that is one piece of text is written as it was
// read. A link whose text is no longer such an address, or whose target was set anew, is left as it is.
const autolinked = (nodes, isAlone) => {
  const { attrs } = linkOf(nodes[0]);
  if (!attrs.autolink || attrs.title || nodes.some((node) => node.type !== 'text')) return nodes;
  const [form, prefix, target] = attrs.autolink.split(' ');
  const address = addressIn(nodes.map((node) => node.text).join(''), form, prefix, target);
  if (!address || ![target, prefix + address].includes(attrs.href)) return nodes;
  let left = address.length;
  return nodes.flatMap((node) => {
    const head = node.text.slice(0, left);
    const tail = node.text.slice(left);
    left -= head.length;
    const others = node.marks.filter((mark) => mark.type !== 'link');
    const parts = [];
    if (head === address && isAlone && !others.some((mark) => mark.type === 'code')) {
      const text = form === 'angle' ? `<${head}>` : head;
      parts.push({ ...node, text, marks: [...others, { type: 'hintText' }] });
    } else if (head) {
      const link = { type: 'link', attrs: { ...attrs, href: prefix + address } };
      parts.push({ ...node, text: head, marks: node.marks.map((mark) => (mark.type === 'link' ? link : mark)) });
    }
    if (tail) parts.push({ ...node, text: tail, marks: others });
    return parts;
  });
};

// A copy of the inline nodes with each link that was read from an address alone brought up to date with its text.
const withAutolinks = (nodes, isAlone) => {
  const runs = [];
  let previous;
  for (const node of nodes) {
    const link = linkOf(node);
    const key = link && JSON.stringify(link.attrs);
    if (key && key === previous) runs.at(-1).push(node);
    else runs.push([node]);
    previous = key;
  }
  return runs.flatMap((run) => (linkOf(run[0]) ? autolinked(run, isAlone) : run));
};

// The marks of text the writer does not escape, and the link mark, whose text cannot hold two levels of brackets.
const LEFT_WHOLE = ['code', 'hintText', 'link'];

// The text node cut around each double-bracket link, with the links marked so the writer does not escape them.
const withLinksKept = (node) => {
  if (node.type !== 'text' || node.marks?.some((mark) => LEFT_WHOLE.includes(mark.type))) return node;
  const marks = [...(node.marks ?? []), { type: 'hintText' }];
  // The links are the parts at the odd indexes.
  return node.text
    .split(WIKI_LINKS)
    .map((text, i) => (i % 2 ? { ...node, text, marks } : { ...node, text }))
    .filter((part) => part.text);
};

// A copy of the document JSON with each marked atom as a text node, so the writer keeps the marks open across it, and
// with the other text the writer would change written as it has to be read.
const writtenAsText = (node, isAlone) => {
  if (ATOMS.includes(node.type) && node.marks?.length) {
    const text = node.type === 'image' ? imageMarkdown(node.attrs) : node.attrs.raw;
    return { type: 'text', text, marks: [...node.marks, { type: 'hintText' }] };
  }
  if (isSpacedCode(node) && node.text.trim()) return spacedCode(node);
  const block = node.type === 'blockquote' ? withAlert(node) : node;
  if (!block.content) return block;
  const content = withParsingDelimiters(withAutolinks(block.content, isAlone))
    .map((child) => writtenAsText(child, isAlone))
    .flatMap(withLinksKept);
  return { ...block, content: withLineStarts(content) };
};

const source = useMarkdownSource();
// The readings of each editor's texts, the one it opened with first.
const versions = new WeakMap();

// The writer puts a full link outside bold, italic and strikethrough, where an address alone is inside them. Both
// show the same, so the meaning of a text is compared with the marks outside.
const MARKS_IN_LINK = /(<a [^>]*>)((?:<(?:strong|em|del)>)+)([^<]*)((?:<\/(?:strong|em|del)>)+)<\/a>/g;
const linkedMeaning = (text) => source.meaning(text).replace(MARKS_IN_LINK, '$2$1$3</a>$4');

// The Markdown the writer makes of the top-level nodes of a document's JSON, one at a time by index. An address is
// written alone only where the block then means what it does with the address as a full link, since a letter typed
// against it would become part of it.
const blockWriter = (editor, json) => {
  const [alone, linked] = [true, false].map((isAlone) => writtenAsText(json, isAlone));
  const render = (doc, index) => editor.markdown.renderNodeToMarkdown(doc.content[index], doc, index);
  return (index) => {
    const short = render(alone, index);
    const long = render(linked, index);
    return short === long || linkedMeaning(short) === linkedMeaning(long) ? short : long;
  };
};

// An entity the writer made of a character that reads the same as itself: an & that starts no entity, a < that opens no
// tag and a > that starts no quote.
const NEEDLESS_AMP = /&amp;(?!(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);)/gi;
const NEEDLESS_LT = /&lt;(?![a-z/!?])/gi;
const GT = /&gt;/g;

// The text with each > written plain, except where it would start a quote.
const plainGreaterThan = (text, startsLine) =>
  text.replace(GT, (entity, at) => {
    const before = text.slice(0, at);
    const isQuote = /\n[ \t]*$/.test(before) || (startsLine && !before.trim());
    return isQuote ? entity : '>';
  });

// Keeps the writer from turning an arrow such as -> or an & between words into an entity. Its types keep the method
// private.
const writePlainCharacters = (manager) => {
  const encode = manager.encodeTextForMarkdown.bind(manager);
  manager.encodeTextForMarkdown = (text, node, parent) => {
    const encoded = encode(text, node, parent);
    // Code is given back as it is.
    if (encoded === text) return text;
    const unescaped = encoded.replace(NEEDLESS_AMP, '&').replace(NEEDLESS_LT, '<');
    return plainGreaterThan(unescaped, /** @type {{ startsLine?: boolean }} */ (node).startsLine);
  };
};

// The manager as the reader of blocks takes it.
const blockReader = (manager) =>
  /** @type {import('@/composables/useMarkdownSource.js').BlockReader} */ (/** @type {unknown} */ (manager));

// Keeps the source of each block of the texts the editor reads, and writes each unchanged block as that source and each
// other one with the writer, whose hints inside bold or italic keep their marks in place of being split around them.
// It must come after Markdown in the extension list, since both set up in onBeforeCreate and the manager it reads
// exists only once Markdown has run.
const hintMarks = (text) => {
  const read = [];
  let marked = 0;
  return Extension.create({
    name: 'hintMarks',
    // Which reading the document was last set from. It is part of the document, so Undo takes it back with the text.
    addGlobalAttributes: () => [{ types: ['doc'], attributes: { reading: { default: 0, rendered: false } } }],
    addProseMirrorPlugins: () => [
      new Plugin({
        appendTransaction: (transactions, before, state) => {
          if (marked === read.length - 1) return null;
          marked = read.length - 1;
          return state.tr.setDocAttribute('reading', marked);
        },
      }),
    ],
    onBeforeCreate: ({ editor }) => {
      versions.set(editor, read);
      writePlainCharacters(editor.markdown);
      editor.markdown.parse = (markdown) => {
        const version = source.read(blockReader(editor.markdown), editor.schema, markdown);
        read.push(version);
        return version.json;
      };
      const json = editor.markdown.parse(text);
      editor.options.content = json.content.length ? json : '';
      editor.getMarkdown = () => {
        let writeBlock = null;
        return source.write(read, editor.state.doc, (index) => {
          writeBlock ??= blockWriter(editor, editor.getJSON());
          return writeBlock(index);
        });
      };
    },
  });
};

// Bold that keeps its mark around a hint, such as the role of **As a <specific role>**.
const HintBold = Bold.extend({
  parseMarkdown: (token, helpers) => markTextAndAtoms('bold', helpers.parseInline(token.tokens || [])),
});

// Italic that saves back the delimiter it was written with, _like this_ or *like this*, and keeps its mark around a
// hint. Italic typed in the editor has no written delimiter and saves as asterisks.
const HintItalic = Italic.extend({
  addAttributes: () => ({ delimiter: { default: '*', rendered: false } }),
  parseMarkdown: (token, helpers) =>
    markTextAndAtoms('italic', helpers.parseInline(token.tokens || []), {
      delimiter: token.raw?.[0] === '_' ? '_' : '*',
    }),
  renderMarkdown: (node, h) => `${node.attrs.delimiter}${h.renderChildren(node)}${node.attrs.delimiter}`,
});

// How a link read from a bare or angle-bracket address was written: the form, what its target puts before the text,
// such as mailto:, and the target itself, with spaces between, which none of them holds. Null for any other link.
const autolinkOf = ({ raw, text, href }) =>
  raw.startsWith('[') || !href.endsWith(text)
    ? null
    : `${raw.startsWith('<') ? 'angle' : 'bare'} ${href.slice(0, href.length - text.length)} ${href}`;

// A link that keeps its mark around an image, such as a badge that links to its page, and remembers that it was written
// as an address alone.
const withLinkedImage = (link) =>
  link.extend({
    addGlobalAttributes: () => [
      {
        types: ['link'],
        attributes: {
          // Kept in the HTML, so an address cut and pasted within the editor is still written as one.
          autolink: {
            default: null,
            parseHTML: (el) => el.dataset.autolink ?? null,
            renderHTML: ({ autolink }) => (autolink ? { 'data-autolink': autolink } : {}),
          },
        },
      },
    ],
    parseMarkdown: (token, helpers) =>
      markTextAndAtoms('link', helpers.parseInline(token.tokens || []), {
        href: token.href,
        title: token.title || null,
        autolink: autolinkOf(token),
      }),
  });

// marked puts the checkbox of a tight item beside the item's text. It belongs at the start of that text.
const withCheckboxInLine = (item) => {
  const [box, line, ...rest] = item.tokens;
  if (box?.type !== 'checkbox' || !line?.tokens) return item;
  return { ...item, tokens: [{ ...line, tokens: [box, ...line.tokens] }, ...rest] };
};

// Tiptap reads a numbered list with its own tokenizer, which takes too few spaces off the lines of an item, so code in it
// gains a space and a second code block is lost. marked reads the numbered ones itself, and Tiptap's tokenizer is left
// with the lettered ones. Each item is read as a bulleted list's is.
const withNumberedList = (list) => {
  const tokenizer = list.config.markdownTokenizer;
  return list.extend({
    markdownTokenizer: {
      ...tokenizer,
      tokenize: (src, tokens, lexer) => (/^ *\d/.test(src) ? undefined : tokenizer.tokenize(src, tokens, lexer)),
    },
    parseMarkdown: (token, helpers) => {
      if (token.type !== 'list' || !token.ordered) return [];
      const attrs = { start: token.start || 1, type: token.typeMarker || null };
      return { type: 'orderedList', attrs, content: helpers.parseChildren(token.items.map(withCheckboxInLine)) };
    },
  });
};

// A code block fenced by more backticks than the code holds in a row, so code that shows a fence stays in its block.
const withLongFence = (codeBlock) =>
  codeBlock.extend({
    renderMarkdown: (node, helpers) => {
      const code = node.content ? helpers.renderChildren(node.content) : '';
      const fence = fenceFor(code, 3);
      return `${fence}${node.attrs?.language || ''}\n${code}\n${fence}`;
    },
  });

// The extensions of StarterKit that are swapped in place for one that keeps more of a text. Bold and Italic keep a hint,
// and stay in place since the order of the marks decides how the writer nests them, such as **`code`**.
const SWAPPED = {
  paragraph: withImageInLine,
  bold: () => HintBold,
  italic: () => HintItalic,
  link: withLinkedImage,
  orderedList: withNumberedList,
  codeBlock: withLongFence,
};

const starterKit = () =>
  StarterKit.config.addExtensions
    .call({ options: { link: { openOnClick: false } } })
    .map((extension) => SWAPPED[extension.name]?.(extension) ?? extension);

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

const extensions = (text, resolveImage, images, handles) => [
  ...starterKit(),
  imageNode(resolveImage, images),
  SendingImage,
  mentionsExtension(handles),
  TrimmedTable.configure({ View: ScrollingTableView }),
  TableKit.configure({ table: false }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Hint,
  HintLine,
  Checkbox,
  WikiLinkText,
  ...markupNodes(new Set()),
  MarkupGuard,
  HintText,
  Markdown,
  hintMarks(text),
];

const trimEnd = (text) => text.replace(/\s+$/, '');

// An editor holding the Markdown text, mounted in element, or headless without one. resolveImage turns an image's
// source into the URL that shows it, images takes the ones the editor draws, and handles gives the team whose mentions
// are colored.
const createEditor = (text, element = null, resolveImage = (src) => src, images = undefined, handles = () => []) => {
  return new Editor({
    element,
    extensions: extensions(text, resolveImage, images, handles),
    content: text,
    contentType: 'markdown',
  });
};

const plain = new Marked({ gfm: true });

// Whether a table row of body holds a link with a pipe that has no backslash. The two cells it becomes would be written
// with backslashes added, and the last cell of the row dropped.
const hasSplitLink = (body) => {
  let isSplit = false;
  plain.walkTokens(plain.lexer(body), (token) => {
    isSplit ||= token.type === 'table' && SPLIT_LINK.test(token.raw);
  });
  return isSplit;
};

// Whether every node holds what the schema allows it, so that editing it cannot drop a part of it. Node.check would
// also refuse the bold or linked code a text may hold, which editing keeps.
const isValid = (doc) => {
  let isAllowed = doc.type.validContent(doc.content);
  doc.descendants((node) => {
    isAllowed &&= node.type.validContent(node.content);
  });
  return isAllowed;
};

// What the visual editor makes of body: the Markdown it would save if nothing were typed, and whether the body opens on
// the Markdown tab. It does when that Markdown differs from body once trailing whitespace is trimmed from both, or when
// writing a block anew would change what the text means.
const fidelity = (body) => {
  const editor = createEditor(body);
  const serialized = editor.getMarkdown();
  const writeNodes = (nodes) => {
    const writeBlock = blockWriter(editor, { type: 'doc', content: nodes.map((node) => node.toJSON()) });
    return nodes.map((_, index) => writeBlock(index)).join('\n\n');
  };
  const isMarkdownNeeded =
    trimEnd(serialized) !== trimEnd(body) ||
    !isValid(editor.state.doc) ||
    hasSplitLink(body) ||
    !source.isKept(versions.get(editor)[0], writeNodes);
  editor.destroy();
  return { serialized, isMarkdownNeeded };
};

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const SAFE = /^(https?|mailto):/i;
// A domain at the start of an address, such as example.com/guide. A page's file, such as home.md, looks like one.
const DOMAIN = /^[^/?#]+\.\p{L}{2,}(?=[/?#]|$)/u;
const PAGE_FILE = /^[^/?#]+\.md(?=[?#]|$)/i;

// The address to link to for what was typed, or null when it is not a web or email address. Only http, https and
// mailto addresses and relative ones pass, so a script address never reaches the file. An address without a scheme is
// a web address when it starts with a domain, and otherwise a path from the file, such as work/onboarding.md.
const linkAddress = (typed) => {
  const href = typed.trim();
  if (!href) return null;
  if (SCHEME.test(href)) return SAFE.test(href) ? href : null;
  return DOMAIN.test(href) && !PAGE_FILE.test(href) ? `https://${href}` : href;
};

// Ends the step of the undo history, so the next change is a step of its own.
const endStep = (editor) => editor.view.dispatch(closeHistory(editor.state.tr));

/**
 * Provides the visual editor of a Markdown text: TipTap, reading and writing Markdown. A block that was not edited is
 * written as it was read. Only the Markdown editor and the description load this file, and only through import(), so
 * TipTap is built as a chunk of its own that the board's first load leaves out.
 *
 * @returns {{
 *   createEditor: (
 *     text: string,
 *     element?: globalThis.HTMLElement | null,
 *     resolveImage?: (src: string) => string,
 *     images?: Set<import('@/composables/useMarkdownEditorImage.js').ShownImage>,
 *     handles?: () => string[],
 *   ) => import('@tiptap/core').Editor,
 *   fidelity: (body: string) => { serialized: string, isMarkdownNeeded: boolean },
 *   linkAddress: (typed: string) => string | null,
 *   endStep: (editor: import('@tiptap/core').Editor) => void,
 * }} The function that makes an editor holding the Markdown text, mounted in the element or headless without one and
 *   showing each image from the URL resolveImage gives for its source, keeping in images the ones it draws and coloring
 *   the mentions of the handles handles gives, the
 *   function that gives what the visual editor makes of a body (the Markdown it would save if nothing were typed, and
 *   whether the body opens on the Markdown tab, since that differs from it once trailing whitespace is trimmed from both
 *   or writing a block anew would change what it means), the function that gives the address to link to for what was
 *   typed, or null when it is not a web or email address (only http, https and mailto addresses and relative ones pass,
 *   so a script address never reaches the file, and an address without a scheme is a web address only when it starts
 *   with a domain), and the function that ends
 *   the editor's step of the undo history, so the next change is a step of its own.
 */
export const useEditorKit = () => {
  return { createEditor, fidelity, linkAddress, endStep };
};
