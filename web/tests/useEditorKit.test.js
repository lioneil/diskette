// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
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

  it('opens a table it would pad on the Markdown tab', () => {
    expect(fidelity(read('./fixtures/table.md')).isMarkdownNeeded).toBe(true);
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

  it('flags HTML the editor cannot give back unchanged', () => {
    expect(fidelity('<details>\n<summary>More</summary>\n\nText\n\n</details>\n').isMarkdownNeeded).toBe(true);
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

  it('makes a bare domain a web address', () => {
    expect(linkAddress('example.com')).toBe('https://example.com');
  });

  it('trims the address', () => {
    expect(linkAddress('  /docs ')).toBe('/docs');
  });
});
