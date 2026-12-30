// The source of the Markdown the visual editor reads. The editor's writer has its own style, so a block that was not
// edited is written back as the text it was read from, and only an edited one goes through the writer.

import { Lexer, Marked } from 'marked';

// Front matter, which is YAML between two lines of dashes at the very start of a text. A blank line after the first one
// makes it a divider.
const FRONT_MATTER = /^---[ \t]*\n(?![ \t]*\n)(?:[\s\S]*?\n)??---[ \t]*(?=\n|$)/;
// The definition of a footnote, which plain Markdown reads as a link or a line of text, so the writer would escape it.
const FOOTNOTE = /^ {0,3}\[\^[^\]\s]+\]:/m;

// Plain GitHub Flavored Markdown, without the extensions of the board or the editor.
const plain = new Marked({ gfm: true, async: false });

const PRE = /(<pre>[\s\S]*?<\/pre>)/;
const BLOCK_TAG = /\s*(<\/?(?:blockquote|div|h[1-6]|hr|li|ol|p|table|tbody|td|th|thead|tr|ul)\b[^>]*>)\s*/g;
// The paragraph a loose list puts around the text of an item.
const LOOSE = /<li><p>([\s\S]*?)<\/p>/g;

// What a text means: its HTML, without the whitespace between blocks and the difference between a tight and a loose
// list. Code blocks are compared as they are.
const meaning = (text) =>
  /** @type {string} */ (plain.parse(text))
    .split(PRE)
    .map((part, i) => (i % 2 ? part : part.trim().replace(BLOCK_TAG, '$1').replace(LOOSE, '<li>$1')))
    .join('');

// The inline tokens plain Markdown reads in a text, such as the link of a bare address.
const inlineTokens = (text) => Lexer.lexInline(text, plain.defaults);

// Reads a text into the document JSON and the source of each of its blocks. The manager is TipTap's MarkdownManager,
// whose lexer and token parser are used one block at a time. A block's gap is what follows it up to the next one: blank
// lines, and whatever makes no node, such as the definition of a reference link.
const read = (manager, schema, markdown) => {
  const text = markdown.replace(/\r\n?/g, '\n');
  const front = FRONT_MATTER.exec(text)?.[0] ?? '';
  const body = text.slice(front.length);
  const blocks = front ? [{ json: [{ type: 'markup', attrs: { raw: front } }], start: 0, source: front }] : [];
  let isComplete = true;
  let cursor = front.length;

  const lexer = manager.createLexer();
  const previousLexer = manager.activeParseLexer;
  manager.activeParseLexer = lexer;
  try {
    for (const token of lexer.lex(body)) {
      const source = token.type === 'space' ? '' : token.raw.replace(/^\n+/, '').replace(/\s+$/, '');
      if (!source) continue;
      const start = text.indexOf(source, cursor);
      const json = manager.parseTokens([token]);
      const isFootnote = token.type !== 'code' && FOOTNOTE.test(source);
      if (isFootnote || start < 0 || (!json.length && meaning(source))) isComplete = false;
      if (start < 0) continue;
      // Past what makes no node too, such as a definition, whose words the next block may repeat.
      cursor = start + source.length;
      if (json.length) blocks.push({ json, start, source });
    }
  } finally {
    manager.activeParseLexer = previousLexer;
  }

  const lead = text.slice(0, blocks[0]?.start ?? text.length);
  const records = [];
  const content = [];
  // Blank lines beyond the one between two blocks are empty paragraphs, as the reader has them. Their record has no
  // source, since the gap before them holds those lines.
  const addEmpty = (gap, previous, next) => {
    if (gap.trim()) return;
    for (const json of manager.createImplicitEmptyParagraphsFromSpace({ raw: gap }, previous, next)) {
      content.push(json);
      records.push({ nodes: [schema.nodeFromJSON(json)], source: '', gap: '' });
    }
  };
  addEmpty(lead, -1, 0);
  blocks.forEach(({ json, start, source }, i) => {
    const gap = text.slice(start + source.length, blocks[i + 1]?.start ?? text.length);
    content.push(...json);
    records.push({ nodes: json.map((node) => schema.nodeFromJSON(node)), source, gap });
    if (i < blocks.length - 1) addEmpty(gap, i, i + 1);
  });

  return { json: { type: 'doc', content }, lead, records, isComplete };
};

// For each node of nodes, the index of the node of read that is equal to it, or -1. The pairs keep their order as far
// as they can (the longest common subsequence), and a block that moved is paired afterwards.
const pair = (read, nodes) => {
  const found = nodes.map(() => -1);
  let head = 0;
  while (head < read.length && head < nodes.length && nodes[head].eq(read[head])) found[head] = head++;
  let tail = 0;
  while (tail < read.length - head && tail < nodes.length - head && nodes.at(-1 - tail).eq(read.at(-1 - tail))) {
    found[nodes.length - 1 - tail] = read.length - 1 - tail;
    tail++;
  }
  const a = read.slice(head, read.length - tail);
  const b = nodes.slice(head, nodes.length - tail);
  const length = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      length[i][j] = a[i].eq(b[j]) ? length[i + 1][j + 1] + 1 : Math.max(length[i + 1][j], length[i][j + 1]);
    }
  }
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i].eq(b[j])) found[head + j++] = head + i++;
    else if (length[i + 1][j] >= length[i][j + 1]) i++;
    else j++;
  }
  const taken = new Set(found);
  nodes.forEach((node, i) => {
    if (found[i] >= 0) return;
    found[i] = read.findIndex((other, k) => !taken.has(k) && node.eq(other));
    taken.add(found[i]);
  });
  return found;
};

const isEmptyParagraph = (node) => node.type.name === 'paragraph' && !node.childCount;

const INDENTED = /^(?: {4}| {0,3}\t)/;

// Whether the code block at i would be read as part of a list it did not follow in the source, being indented.
const joinsList = (nodes, i, source) =>
  nodes[i].type.name === 'codeBlock' &&
  INDENTED.test(source) &&
  !!nodes
    .slice(0, i)
    .findLast((node) => !isEmptyParagraph(node))
    ?.type.name.endsWith('List');

// The Markdown of the document: the source of each block that is as it was read, and writeBlock's for any other. The
// reading the document was set from comes first, and a block it does not know takes its source from another reading.
// Two blocks that followed each other in the source keep their gap, and others get one blank line.
const write = (versions, doc, writeBlock) => {
  const nodes = [];
  doc.forEach((node) => nodes.push(node));
  while (nodes.length && isEmptyParagraph(nodes.at(-1))) nodes.pop();

  const version = versions[doc.attrs.reading];
  const entries = version.records.flatMap((record, index) =>
    record.nodes.map((node, offset) => ({ node, record, index, offset })),
  );
  const found = pair(
    entries.map((entry) => entry.node),
    nodes,
  );
  const others = versions.toReversed().flatMap((other) => other.records);

  const parts = [];
  for (let i = 0; i < nodes.length; i++) {
    const entry = entries[found[i]];
    const isWhole =
      entry?.offset === 0 && entry.record.nodes.every((node, offset) => found[i + offset] === found[i] + offset);
    const record = isWhole
      ? entry.record
      : others.find((other) => other.source && other.nodes.every((node, offset) => nodes[i + offset]?.eq(node)));
    const index = isWhole ? entry.index : null;
    const isNeighbor = index !== null && parts.at(-1)?.index === index - 1;
    if (record && (isNeighbor || !joinsList(nodes, i, record.source))) {
      parts.push({ text: record.source, index });
      i += record.nodes.length - 1;
    } else parts.push({ text: writeBlock(i), index: null });
  }

  const written = new Set();
  // What a gap holds besides blank lines is written once, wherever its block ends up.
  const residue = (index) => {
    const rest = version.records[index]?.gap.trim();
    if (rest) written.add(index);
    return rest ? `\n\n${rest}` : '';
  };
  let text = '';
  parts.forEach((part, i) => {
    const previous = parts[i - 1];
    if (!previous) text = part.index === 0 ? version.lead : '';
    else if (previous.index !== null && part.index === previous.index + 1) {
      text += version.records[previous.index].gap;
      written.add(previous.index);
    } else text += `${previous.index === null ? '' : residue(previous.index)}\n\n`;
    text += part.text;
  });
  version.records.forEach((record, index) => {
    if (!written.has(index)) text += residue(index);
  });
  if (version.lead.trim() && parts[0]?.index !== 0) text = `${version.lead.trim()}\n\n${text}`;
  return text.replace(/&nbsp;/g, '').trim() ? text : '';
};

// Whether writing any one block of a version anew leaves what the text means as it was. Each block is compared with its
// two neighbors, so a written block that would join one of them is caught.
const isKept = ({ records, lead, isComplete }, writeNodes) => {
  if (!isComplete) return false;
  const blocks = records.filter((record) => record.source);
  const definitions = [lead, ...records.map((record) => record.gap)].map((gap) => gap.trim()).join('\n');
  return blocks.every((block, i) => {
    const previous = blocks[i - 1];
    const next = blocks[i + 1];
    const around = (source, before, after) =>
      `${previous ? previous.source + before : ''}${source}${next ? after + next.source : ''}\n\n${definitions}`;
    return (
      meaning(around(block.source, previous?.gap, block.gap)) ===
      meaning(around(writeNodes(block.nodes), '\n\n', '\n\n'))
    );
  });
};

/**
 * The parts of TipTap's MarkdownManager that reading a text uses. Its types keep them private.
 *
 * @typedef {object} BlockReader
 * @property {() => import('marked').Lexer} createLexer - Gives a lexer with the manager's tokenizers.
 * @property {import('marked').Lexer | null} activeParseLexer - The lexer that reads the text being parsed.
 * @property {(tokens: import('marked').Token[]) => import('@tiptap/core').JSONContent[]} parseTokens - Makes nodes of
 *   the tokens.
 * @property {(
 *   token: { raw: string },
 *   previous: number,
 *   next: number,
 * ) => import('@tiptap/core').JSONContent[]} createImplicitEmptyParagraphsFromSpace - Gives the empty paragraphs that
 *   blank lines stand for, between the blocks at previous and next, -1 for none.
 */

/**
 * Provides the source of the Markdown the visual editor reads, so what was not edited is saved as it was written.
 *
 * @returns {{
 *   read: (
 *     manager: BlockReader,
 *     schema: import('@tiptap/pm/model').Schema,
 *     markdown: string,
 *   ) => MarkdownVersion,
 *   write: (
 *     versions: MarkdownVersion[],
 *     doc: import('@tiptap/pm/model').Node,
 *     writeBlock: (index: number) => string,
 *   ) => string,
 *   isKept: (version: MarkdownVersion, writeNodes: (nodes: import('@tiptap/pm/model').Node[]) => string) => boolean,
 *   meaning: (text: string) => string,
 *   inlineTokens: (text: string) => import('marked').Token[],
 * }} The function that reads a text with TipTap's MarkdownManager into its document JSON and the source of each block,
 *   the function that gives the Markdown of a document, taking the source of each block that is unchanged from one of
 *   the versions read and writeBlock's for any other (by its index in the document), and the function that says whether
 *   writing any one block of a version with writeNodes keeps what the text means to GitHub Flavored Markdown, the
 *   function that gives that meaning as HTML, and the one that gives the inline tokens of a text.
 */
export const useMarkdownSource = () => {
  return { read, write, isKept, meaning, inlineTokens };
};

/**
 * One reading of a text.
 *
 * @typedef {object} MarkdownVersion
 * @property {import('@tiptap/core').JSONContent} json - The document.
 * @property {string} lead - What comes before the first block.
 * @property {{ nodes: import('@tiptap/pm/model').Node[], source: string, gap: string }[]} records - The blocks in order:
 *   the nodes each one became, the text it was read from and what follows it.
 * @property {boolean} isComplete - Whether every part of the text with content became a node with a known source.
 */
