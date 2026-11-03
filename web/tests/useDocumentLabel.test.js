import { describe, expect, it, vi } from 'vitest';

const copied = vi.hoisted(() => []);
vi.mock('@/composables/useClipboard.js', () => ({ useClipboard: () => ({ copyPath: (path) => copied.push(path) }) }));

import IconFileText from '@/components/icons/IconFileText.vue';
import IconListOrdered from '@/components/icons/IconListOrdered.vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md' };

describe('a document label', () => {
  it('names a spec by its kind and file name, with its icon and address', () => {
    const label = useDocumentLabel(SPEC);
    expect(label.kind.value).toBe('Spec');
    expect(label.fileName.value).toBe('DEV-0010-spec-sprints.md');
    expect(label.icon.value).toBe(IconNotebookPen);
    expect(label.fileUrl.value).toBe('/files/docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md');
  });

  it('gives a plan its list icon and any other kind the file icon', () => {
    expect(useDocumentLabel({ kind: 'plan', path: 'a/b.md' }).icon.value).toBe(IconListOrdered);
    expect(useDocumentLabel({ kind: 'design', path: 'a/b.md' }).icon.value).toBe(IconFileText);
  });

  it('encodes each part of the address', () => {
    const label = useDocumentLabel({ kind: 'notes', path: 'docs/dev/todo/ABC-0001/a b#1.md' });
    expect(label.fileUrl.value).toBe('/files/docs/dev/todo/ABC-0001/a%20b%231.md');
  });

  it('copies the path', () => {
    useDocumentLabel(SPEC).copyPath();
    expect(copied).toEqual([SPEC.path]);
  });
});
