// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { GapCursor } from '@tiptap/pm/gapcursor';
import { TextSelection } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';
import { useEditorKit } from '@/composables/useEditorKit.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { createEditor, fidelity, linkAddress } = useEditorKit();

describe('fidelity', () => {
  for (const path of [
    './fixtures/plain.md',
    './fixtures/tasks.md',
    '../../internal/domain/templates/feature.md',
    '../../internal/domain/templates/bug.md',
    '../../internal/domain/templates/task.md',
    '../../internal/domain/templates/epic.md',
    '../../.diskette/templates/feature.md',
  ]) {
    it(`opens ${path} visually and gives it back unchanged`, () => {
      const body = read(path);
      const { serialized, isMarkdownNeeded } = fidelity(body);
      expect(isMarkdownNeeded).toBe(false);
      expect(serialized.trimEnd()).toBe(body.trimEnd());
    });
  }

  it('opens a table it would pad on the Visual tab and gives it back as written', () => {
    const body = read('./fixtures/table.md');
    expect(fidelity(body)).toEqual({ serialized: body.trimEnd(), isMarkdownNeeded: false });
  });
  it('ignores trailing whitespace', () => {
    expect(fidelity('One line.\n\n\n').isMarkdownNeeded).toBe(false);
  });

  const keeps = (body) => {
    const { serialized, isMarkdownNeeded } = fidelity(body);
    expect(isMarkdownNeeded).toBe(false);
    expect(serialized.trimEnd()).toBe(body.trimEnd());
  };

  it('keeps an image with a title and escapes between words', () => {
    keeps('Before ![a \\[b\\]](images/x.png "Title") after.\n');
    const described = saveAfter('![a](images/x.png "Title")\n', (editor) => {
      editor.commands.setNodeSelection(1);
      editor.commands.updateAttributes('image', { alt: 'it`s <b>' });
    });
    expect(described).toBe('![it\\`s \\<b>](images/x.png "Title")');
  });

  it('keeps italic written with underscores', () => {
    keeps('**As a team lead**, _I want to export_, **so that** _I can share_.\n');
  });

  it('keeps italic written with asterisks', () => {
    keeps('**As a team lead**, *I want to export*, **so that** *I can share*.\n');
  });

  it('keeps both italic delimiters in one paragraph', () => {
    keeps('_one_ and *two*\n');
  });

  it('keeps a hint inside bold and italic', () => {
    keeps('**As a <specific role>**, _I want <capability>_, **so that** _<benefit>_.\n');
  });

  it('keeps bold around inline code', () => {
    keeps('**`code`** here\n');
  });

  it('keeps bold and italic around struck text', () => {
    keeps('**~~x~~** and *~~x~~*\n');
  });

  it('keeps italic that touches a word with the delimiter that parses', () => {
    keeps('_foo_.bar and *foo*bar\n');
  });

  const saveAfter = (body, edit) => {
    const editor = createEditor(body);
    edit(editor);
    const markdown = editor.getMarkdown().trimEnd();
    editor.destroy();
    return markdown;
  };

  it('writes asterisks when an edit puts a letter against underscore italic', () => {
    const unItalic = saveAfter('_foobar_\n', (editor) => {
      editor.commands.setTextSelection({ from: 4, to: 7 });
      editor.commands.toggleItalic();
    });
    expect(unItalic).toBe('*foo*bar');
    const typed = saveAfter('_foo_\n', (editor) => {
      editor.commands.setTextSelection(4);
      editor.commands.unsetMark('italic');
      editor.commands.insertContent('s');
    });
    expect(typed).toBe('*foo*s');
  });

  it('writes italic typed in the editor with asterisks', () => {
    const editor = createEditor('word\n');
    editor.commands.setTextSelection({ from: 1, to: 5 });
    editor.commands.toggleItalic();
    const markdown = editor.getMarkdown().trimEnd();
    editor.destroy();
    expect(markdown).toBe('*word*');
  });
});

describe('blocks that were not edited', () => {
  // A mounted editor has the undo history. edit gets it, and the position at the end of the first textblock that holds
  // find, or is one.
  const edited = (body, find, edit = (editor, at) => editor.commands.insertContentAt(at, ' more')) => {
    const editor = createEditor(body, document.createElement('div'));
    let end = null;
    editor.state.doc.descendants((node, pos) => {
      if (end === null && node.isTextblock && node.textContent.includes(find)) end = pos + node.nodeSize - 1;
    });
    edit(editor, end);
    const saved = editor.getMarkdown();
    editor.destroy();
    return saved;
  };

  const page = [
    '---\npublish: true\n---',
    '# Title\nText right under it.',
    '|A|B|\n|---|---|\n|one|2|',
    '<details><summary>Bad</summary>\n\n* starred\n\n</details>',
    'The last paragraph',
  ].join('\n\n');

  it('writes a word added to one block and leaves every other line as it was', () => {
    expect(edited(page, 'last')).toBe(`${page} more`);
    expect(edited(page, 'Title')).toBe(page.replace('# Title\n', '# Title more\n\n'));
  });

  it('gives the source back after an undo', () => {
    const saved = edited(page, 'one', (editor, at) => {
      editor.commands.insertContentAt(at, ' more');
      editor.commands.undo();
    });
    expect(saved).toBe(page);
  });

  it('keeps the blank lines, a definition and the way each block was written', () => {
    const body = '***\n\n\n\n* a [link][r]\n\n[r]: https://x.test\n\n_Last_';
    expect(edited(body, 'Last')).toBe('***\n\n\n\n* a [link][r]\n\n[r]: https://x.test\n\n_Last more_');
  });

  it('gives the source of a text set later, and of the one before it after an undo', () => {
    const fill = (editor) => editor.commands.setContent('* other', { contentType: 'markdown' });
    expect(edited('* first', 'first', fill)).toBe('* other');
    const back = edited('* first', 'first', (editor) => {
      fill(editor);
      editor.commands.undo();
    });
    expect(back).toBe('* first');
  });

  it('keeps every code block of a numbered list item and its indent', () => {
    const body = '1. Tag it:\n\n   ```sh\n   git pull\n   ```\n\n   ```sh\n   git push\n   ```';
    expect(edited(body, 'Tag')).toBe('1. Tag it: more\n   ```sh\n   git pull\n   ```\n   ```sh\n   git push\n   ```');
  });

  for (const [name, body, saved] of [
    ['a linked image', 'See [![b](i.svg)](page) here', 'See [![b](i.svg)](page) here more'],
    ['an alert', '> [!WARNING]\n> Careful', '> [!WARNING]\n> Careful more'],
    ['a code span that starts with a space', 'A ` *` line', 'A ` *` line more'],
    ['HTML in a line', 'Press <kbd>Esc</kbd> now', 'Press <kbd>Esc</kbd> now more'],
    ['the checkbox of a numbered list', '1. [ ] **Given** a ticket', '1. [ ] **Given** a ticket more'],
    ['code that shows a fence', 'Text\n\n````md\n```\nx\n```\n````', 'Text more\n\n````md\n```\nx\n```\n````'],
    ['an arrow and an ampersand', 'A -> B <- C & D < E now', 'A -> B <- C & D < E now more'],
  ]) {
    it(`keeps ${name} when its own block is edited`, () => {
      expect(fidelity(body).isMarkdownNeeded).toBe(false);
      expect(
        edited(body, name === 'code that shows a fence' ? 'Text' : body.match(/here|Careful|line|now|ticket/)[0]),
      ).toBe(saved);
    });
  }

  // Puts text in place of the first find, typed as in the editor.
  const retyped = (body, find, text) =>
    edited(body, find, (editor) => {
      let from = null;
      editor.state.doc.descendants((node, pos) => {
        if (from === null && node.isText && node.text.includes(find)) from = pos + node.text.indexOf(find);
      });
      editor.view.dispatch(editor.state.tr.insertText(text, from, from + find.length));
    });

  for (const written of [
    'https://old.test/a_b?c=*d',
    '<https://old.test/guide>',
    'www.old.test',
    'team@old.test',
    '<team@old.test>',
    '**https://old.test**',
    '**see <https://old.test> now**',
  ]) {
    it(`keeps the address ${written} an address whose target follows its text`, () => {
      const body = `See ${written} for more.`;
      expect(fidelity(body).isMarkdownNeeded).toBe(false);
      expect(retyped(body, 'old', 'new')).toBe(body.replace('old', 'new'));
      expect(retyped(body, 'more', 'less')).toBe(body.replace('more', 'less'));
    });
  }

  it('keeps the target of an address whose text is no longer one, or is written apart from it', () => {
    const body = 'See www.old.test now';
    expect(retyped(body, 'www.old.test', 'the guide')).toBe('See [the guide](http://www.old.test) now');
    expect(retyped('[old.test](https://other.test)', 'old', 'new')).toBe('[new.test](https://other.test)');
    expect(retyped(body, 'www.old.test', 'www.old.test, then')).toBe('See www.old.test, then now');
    const linked = edited(body, 'now', (editor) =>
      editor.chain().setTextSelection(8).extendMarkRange('link').setLink({ href: 'https://other.test' }).run(),
    );
    expect(linked).toBe('See [www.old.test](https://other.test) now');
  });

  it('writes an address in full where the text around it would become part of it, or a mark is inside it', () => {
    expect(retyped('See https://old.test now', 'See ', 'See x')).toBe('See x[https://old.test](https://old.test) now');
    const bold = edited('https://old.test', 'old', (editor) =>
      editor.chain().setTextSelection({ from: 9, to: 12 }).toggleBold().run(),
    );
    expect(bold).toBe('[https://**old**.test](https://old.test)');
  });

  it('writes a code block anew with a fence longer than the one it shows', () => {
    expect(edited('````md\n```\nx\n```\n````', '```')).toBe('````md\n```\nx\n``` more\n````');
  });

  for (const [name, body] of [
    ['a footnote', 'Text[^1].\n\n[^1]: The note.'],
    ['an entity the writer would replace', 'Fish &copy; chips'],
    ['Windows line endings', 'One\r\n\r\nTwo\r\n'],
  ]) {
    it(`opens ${name} on the Markdown tab`, () => {
      expect(fidelity(body).isMarkdownNeeded).toBe(true);
    });
  }

  it('holds front matter as one atom and leaves a divider at the start a divider', () => {
    const first = (body) => {
      const editor = createEditor(body);
      const { type, attrs } = editor.state.doc.firstChild;
      editor.destroy();
      return [type.name, attrs.raw];
    };
    expect(first(page)).toEqual(['markup', '---\npublish: true\n---']);
    expect(first('---\n\nText\n\n---\n')[0]).toBe('horizontalRule');
  });

  it('takes front matter and HTML from Markdown only', () => {
    const editor = createEditor('a\n');
    editor.commands.setContent('<p data-markup="<script>">x</p>', { contentType: 'html' });
    const types = [];
    editor.state.doc.descendants((node) => {
      types.push(node.type.name);
    });
    editor.destroy();
    expect(types).not.toContain('markup');
  });

  const press = (editor, key, ctrlKey = false) =>
    editor.view.someProp('handleKeyDown', (handle) =>
      handle(editor.view, new KeyboardEvent('keydown', { key, ctrlKey })),
    );
  // Puts the cursor at the start, or the end, of the first textblock with that text.
  const caret = (editor, text, atEnd = false) => {
    let at = null;
    editor.state.doc.descendants((node, pos) => {
      if (at === null && node.isTextblock && node.textContent === text) at = atEnd ? pos + node.nodeSize - 1 : pos + 1;
    });
    editor.commands.setTextSelection(at);
  };
  const tagged = '---\na: 1\n---\n\n# Title\n\n<details>\n\nInside\n\n</details>\n\nAfter';

  it('keeps front matter and HTML tags beside the cursor when Backspace or Delete is pressed', () => {
    for (const [text, atEnd, key, ctrlKey] of [
      ['Title', false, 'Backspace', false],
      ['Title', false, 'Backspace', true],
      ['After', false, 'Backspace', false],
      ['Title', true, 'Delete', false],
      ['Inside', true, 'Delete', true],
    ]) {
      const editor = createEditor(tagged, document.createElement('div'));
      caret(editor, text, atEnd);
      press(editor, key, ctrlKey);
      expect(editor.getMarkdown(), `${key} at ${text}`).toBe(tagged);
      editor.destroy();
    }
  });

  it('removes an empty line beside an HTML tag, and a tag that is part of a selection', () => {
    for (const key of ['Backspace', 'Delete']) {
      const editor = createEditor(tagged, document.createElement('div'));
      caret(editor, 'After');
      editor.commands.splitBlock();
      caret(editor, '');
      press(editor, key);
      expect(editor.getMarkdown(), key).toBe(tagged);
      editor.destroy();
    }
    const selected = edited(tagged, 'After', (editor, at) => {
      caret(editor, 'Inside');
      editor.commands.setTextSelection({ from: editor.state.selection.from, to: at });
      editor.commands.deleteSelection();
    });
    expect(selected).not.toContain('</details>');
    // A text set over the whole document, as from the Markdown source, may hold fewer tags.
    expect(edited(tagged, 'After', (editor) => editor.commands.setContent('Plain', { contentType: 'markdown' }))).toBe(
      'Plain',
    );
  });

  it('keeps an HTML tag in a line when the text beside it is deleted', () => {
    const editor = createEditor('One<br>two', document.createElement('div'));
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 5)));
    editor.view.dispatch(editor.state.tr.delete(4, 5));
    expect(editor.getMarkdown()).toBe('One<br>two');
    expect(editor.state.schema.nodes.markupInline.spec.selectable).toBe(false);
    editor.destroy();
  });

  it('takes nothing above front matter', () => {
    const editor = createEditor(tagged, document.createElement('div'));
    editor.view.dispatch(editor.state.tr.setSelection(new GapCursor(editor.state.doc.resolve(0))));
    expect(editor.state.selection.from).not.toBe(0);
    editor.commands.insertContentAt(0, '<p>New</p>');
    expect(editor.getMarkdown()).toBe(tagged);
    editor.destroy();
  });

  it('keeps what was changed in the Markdown source when a later edit gives an earlier text', () => {
    const later = '| A | B |\n| - | - |\n| 1 | 2 |\n\nOne X\n\nTwo\n\n[ref]: https://x.test';
    const editor = createEditor('|A|B|\n|-|-|\n|1|2|\n\nOne\n\nTwo', document.createElement('div'));
    editor.commands.setContent(later, { contentType: 'markdown' });
    let at = null;
    editor.state.doc.descendants((node, pos) => {
      if (node.isText && node.text === 'One X') at = pos + 3;
    });
    editor.commands.deleteRange({ from: at, to: at + 2 });
    expect(editor.getMarkdown()).toBe(later.replace('One X', 'One'));
    editor.destroy();
  });

  it('gives a block the later source does not hold the source an earlier one has for it', () => {
    const editor = createEditor('* first', document.createElement('div'));
    editor.commands.setContent('Other', { contentType: 'markdown' });
    editor.commands.insertContentAt(editor.state.doc.content.size, '<ul><li><p>first</p></li></ul>');
    expect(editor.getMarkdown()).toBe('Other\n\n* first');
    editor.destroy();
  });

  it('keeps the definitions of a later source that has a footnote', () => {
    const body = 'See [docs][r].\n\nKeep\n\n[r]: https://x.test';
    const later = `${body}\n\nNote[^1]\n\n[^1]: n`;
    const saved = edited(body, 'Keep', (editor) => {
      editor.commands.setContent(later, { contentType: 'markdown' });
      let at = null;
      editor.state.doc.descendants((node, pos) => {
        if (node.isText && node.text === 'Keep') at = pos + node.nodeSize;
      });
      editor.commands.insertContentAt(at, ' more');
    });
    // The definition after the edited block moves to the end.
    expect(saved).toBe('See [docs][r].\n\nKeep more\n\nNote[^1]\n\n[r]: https://x.test\n\n[^1]: n');
  });

  it('keeps indented code out of the list it comes to follow', () => {
    const editor = createEditor('- a\n\nb\n\n    code', document.createElement('div'));
    let from = null;
    editor.state.doc.forEach((node, offset) => {
      if (node.textContent === 'b') from = offset;
    });
    editor.commands.deleteRange({ from, to: from + 3 });
    expect(editor.getMarkdown()).toBe('- a\n\n```\ncode\n```');
    editor.destroy();
  });

  it('does not take the words of a definition for the block after it', () => {
    expect(edited('[Setup]: setup.md\n\nSetup', 'Setup')).toBe('[Setup]: setup.md\n\nSetup more');
  });

  it('writes a > after bold or code as it was typed', () => {
    expect(edited('**Settings** > **Board** and `a` > b now', 'now')).toBe(
      '**Settings** > **Board** and `a` > b now more',
    );
  });

  const links = '[[Name]] [[Name|label]] [[Name#Some Heading]] [[my_page]]';
  const cell = links.replace('|', '\\|');

  for (const [name, body] of [
    ['a paragraph', `${links} end`],
    ['a list item', `- ${links} end`],
    ['a numbered list item', `1. ${links} end`],
    ['a heading', `## ${links} end`],
    ['a quote', `> ${links} end`],
    ['a table', `| A | B |\n| - | - |\n| ${cell} end | b |`],
    ['the text of a paragraph with an escaped pipe', '[[a\\|b]] end'],
    ['brackets after a backslash, an ! or in brackets', '\\[[a]] ![[b]] \\[see [[c]]](y.md) end'],
    ['a Markdown link that shows one', '[\\[\\[a\\]\\]](y.md) end'],
    ['escaped brackets beside a link', '\\[\\[a\\]\\] [\\[b\\]\\] \\[\\[c]] [\\[d]\\] \\[[e\\]\\] \\![[f]] [[g]] end'],
  ]) {
    it(`keeps every double-bracket link of ${name} when a word is added`, () => {
      expect(fidelity(body).isMarkdownNeeded).toBe(false);
      const saved = edited(body, 'end');
      // An edited table is padded anew.
      expect(saved.replace(/ +/g, ' ').replace(/-+/g, '-')).toBe(body.replace('end', 'end more'));
    });
  }

  it('saves a typed double-bracket link as typed, with a backslash before a pipe in a table', () => {
    const type = (editor, at) => editor.commands.insertContentAt(at, ' [[a_b|c]]');
    expect(edited('end', 'end', type)).toBe('end [[a_b|c]]');
    expect(edited('| A |\n| - |\n| end |', 'end', type)).toContain('| end [[a_b\\|c]] |');
  });

  it('keeps a Markdown link whose text is in brackets a link', () => {
    expect(edited('[[Name]](x.md) end', 'end')).toBe('[\\[Name\\]](x.md) end more');
  });

  it('opens a table row with a pipe that has no backslash on the Markdown tab', () => {
    for (const body of ['| A | B |\n| - | - |\n| [[a|b]] | c |', 'A | B\n- | -\n[[a|b]] | c']) {
      expect(fidelity(body).isMarkdownNeeded, body).toBe(true);
    }
  });
});

describe('hints', () => {
  it('holds each comment and placeholder of the feature template as a hint', () => {
    const editor = createEditor(read('../../internal/domain/templates/feature.md'));
    const hints = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'hint') hints.push(node.attrs.raw);
    });
    editor.destroy();
    expect(hints.filter((raw) => raw.startsWith('<!--'))).toHaveLength(7);
    expect(hints).toContain('<specific role>');
  });

  it('holds a written checkbox as a hint', () => {
    const editor = createEditor('1. [ ] <!-- a criterion -->\n');
    const hints = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'hint') hints.push(node.attrs.raw);
    });
    editor.destroy();
    expect(hints).toContain('[ ]');
  });
});

describe('real HTML', () => {
  const hintsIn = (body) => {
    const editor = createEditor(body);
    const hints = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'hint') hints.push(node.attrs.raw);
    });
    editor.destroy();
    return hints;
  };

  it('keeps HTML tags out of the hints', () => {
    for (const tag of [
      '<br/>',
      '<br />',
      '<hr>',
      '<details>',
      '</details>',
      '<summary>',
      '<div class="x">',
      '<a href="x">',
    ]) {
      expect(hintsIn(`a ${tag} b\n`), tag).toEqual([]);
    }
  });

  it('gives HTML around Markdown back unchanged', () => {
    const body = '<details>\n<summary>More</summary>\n\nText with <kbd>Esc</kbd>\n\n</details>\n';
    expect(fidelity(body)).toEqual({ serialized: body.trimEnd(), isMarkdownNeeded: false });
  });

  it('does not parse pasted markup claiming to be a hint unless it is one hint', () => {
    const paste = (raw) => {
      const el = document.createElement('div');
      const span = document.createElement('span');
      span.className = 'editor-hint';
      span.dataset.raw = raw;
      span.textContent = 'x';
      el.append(span);
      const editor = createEditor('', null);
      editor.commands.setContent(el.innerHTML, { contentType: 'html' });
      const out = editor.getMarkdown();
      editor.destroy();
      return out;
    };
    expect(paste('x\n# injected')).not.toContain('injected');
    expect(paste('<!-- a --> b <!-- c -->')).not.toContain('<!--');
    expect(paste('<specific role>')).toBe('<specific role>');
  });
});

describe('linkAddress', () => {
  for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', 'vbscript:x']) {
    it(`refuses ${bad}`, () => {
      expect(linkAddress(bad)).toBeNull();
    });
  }

  for (const good of ['https://a.b', 'http://a.b', 'mailto:a@b.c', '/docs', '#top', './x']) {
    it(`accepts ${good}`, () => {
      expect(linkAddress(good)).toBe(good);
    });
  }

  for (const path of ['work/Onboarding.md', 'onboarding.md', 'Home.md#day-1', '../a/b.md', 'v1.2/notes.md', 'README']) {
    it(`keeps the path ${path}`, () => {
      expect(linkAddress(path)).toBe(path);
    });
  }

  for (const domain of ['example.com', 'www.example.com/a.md', 'example.com?q=1']) {
    it(`makes ${domain} a web address`, () => {
      expect(linkAddress(domain)).toBe(`https://${domain}`);
    });
  }

  it('trims the address', () => {
    expect(linkAddress('  /docs ')).toBe('/docs');
  });
});
