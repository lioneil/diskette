// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { useEditorKit } from '@/composables/useEditorKit.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { createEditor, fidelity } = useEditorKit();

describe('fidelity', () => {
  for (const name of ['plain', 'tasks', 'template-feature', 'template-bug', 'template-task']) {
    it(`opens ${name}.md visually and gives it back unchanged`, () => {
      const body = read(`./fixtures/${name}.md`);
      const { serialized, needsMarkdown } = fidelity(body);
      expect(needsMarkdown).toBe(false);
      expect(serialized.trimEnd()).toBe(body.trimEnd());
    });
  }

  it('opens a table it would pad on the Markdown tab', () => {
    expect(fidelity(read('./fixtures/table.md')).needsMarkdown).toBe(true);
  });

  it('ignores trailing whitespace', () => {
    expect(fidelity('One line.\n\n\n').needsMarkdown).toBe(false);
  });
});

describe('hints', () => {
  it('holds each comment, placeholder and written checkbox of the feature template as a hint', () => {
    const editor = createEditor(read('./fixtures/template-feature.md'));
    const hints = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'hint') hints.push(node.attrs.raw);
    });
    editor.destroy();
    expect(hints.filter((raw) => raw.startsWith('<!--'))).toHaveLength(3);
    expect(hints).toContain('<specific role>');
    expect(hints).toContain('[ ]');
  });
});
