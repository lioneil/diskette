import { readFileSync } from 'node:fs';
import { Marked } from 'marked';
import { describe, expect, it } from 'vitest';
import { useHints } from '@/composables/useHints.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const markdown = new Marked({ gfm: true, async: false }, { extensions: useHints().markedHints });
const count = (html, text) => html.split(text).length - 1;

describe('markedHints', () => {
  it('renders the feature template comments as hint lines and its placeholders as hints', () => {
    const html = markdown.parse(read('../../internal/domain/templates/feature.md'));
    expect(count(html, '<p><span class="editor-hint">')).toBe(3);
    expect(html).toContain(
      `<li><p><span class="editor-hint">what this ticket leaves out, so reviewers don't expect it</span>`,
    );
    expect(html).toContain('<span class="editor-hint">specific role</span>');
    expect(html).toContain('<span class="editor-hint">capability</span>');
    expect(html).not.toContain('<!--');
    expect(html).not.toContain('&lt;');
  });

  it('renders a hint inside a list item', () => {
    expect(markdown.parse('1. <!-- next action -->\n')).toContain('<span class="editor-hint">next action</span>');
  });

  it('writes a comment holding markup as text', () => {
    expect(markdown.parse('<!-- <img src=x onerror=alert(1)> -->\n')).toBe(
      '<p><span class="editor-hint">&lt;img src=x onerror=alert(1)&gt;</span></p>\n',
    );
  });

  it('leaves a comment in code as code', () => {
    expect(markdown.parse('`<!-- x -->`\n')).toBe('<p><code>&lt;!-- x --&gt;</code></p>\n');
  });

  it('leaves links, inline HTML tags and URLs in angle brackets alone', () => {
    const html = markdown.parse('<https://example.com> and <em>this</em>\n');
    expect(html).not.toContain('editor-hint');
  });

  it('leaves real HTML tags alone', () => {
    for (const tag of [
      '<br/>',
      '<br />',
      '<hr>',
      '<details>',
      '</details>',
      '<summary>',
      '<div class="x">',
      '<a href="x">',
      '<p>',
    ]) {
      expect(markdown.parse(`a ${tag} b\n`), tag).not.toContain('editor-hint');
    }
  });

  it('still renders multi-word placeholders and comments as hints', () => {
    for (const [src, words] of [
      ['<specific role>', 'specific role'],
      ['<link or reference>', 'link or reference'],
      ['<precondition>', 'precondition'],
      ['<!-- note -->', 'note'],
    ]) {
      expect(markdown.parse(`a ${src} b\n`), src).toContain(`<span class="editor-hint">${words}</span>`);
    }
  });
});
