import { nextTick, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ refreshed: null, getFile: null }));
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => ({ refreshed: fake.refreshed }) }));
vi.mock('@/api/files.js', () => ({ getFile: (path) => fake.getFile(path) }));

import { useDocumentFile } from '@/composables/useDocumentFile.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md' };
const PLAN = { kind: 'plan', path: 'docs/dev/done/DEV-0033/DEV-0033-plan-show-the-active-sprint-on-the-web-board.md' };
const textOf = (doc) => `# ${doc.path.split('/').pop()}`;

// Lets pending promises and watchers run.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// A promise the test settles by hand.
function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let doc;
let els;

describe('the document file', () => {
  beforeEach(() => {
    fake.refreshed = ref(0);
    fake.getFile = vi.fn(async (path) => `# ${path.split('/').pop()}`);
    doc = ref(SPEC);
    els = { body: ref({ scrollTop: 0 }), title: ref({ focus: vi.fn() }), focus: false };
  });

  it('shows the skeleton until the file arrives', async () => {
    const wait = deferred();
    fake.getFile = vi.fn(() => wait.promise);
    const file = useDocumentFile(doc, els);
    expect(file.isLoading.value).toBe(true);
    expect(fake.getFile).toHaveBeenCalledWith(SPEC.path);
    wait.resolve('# Spec');
    await settle();
    expect(file.isLoading.value).toBe(false);
    expect(file.text.value).toBe('# Spec');
  });

  it('shows why a first load failed', async () => {
    fake.getFile = vi.fn(async () => {
      throw { message: 'Not found', hint: 'The file may have moved.' };
    });
    const file = useDocumentFile(doc, els);
    await settle();
    expect(file.text.value).toBeNull();
    expect(file.failure.value).toEqual({ message: 'Not found', hint: 'The file may have moved.' });
  });

  it('loads another document from the top', async () => {
    const file = useDocumentFile(doc, els);
    await settle();
    els.body.value.scrollTop = 300;
    doc.value = PLAN;
    await nextTick();
    expect(els.body.value.scrollTop).toBe(0);
    await settle();
    expect(file.text.value).toBe(textOf(PLAN));
  });

  it('reloads in place on a live update and keeps the scroll position', async () => {
    const file = useDocumentFile(doc, els);
    await settle();
    els.body.value.scrollTop = 250;
    const wait = deferred();
    fake.getFile = vi.fn(() => wait.promise);
    fake.refreshed.value++;
    await nextTick();
    expect(fake.getFile).toHaveBeenCalledWith(SPEC.path);
    expect(file.isLoading.value).toBe(false);
    expect(file.text.value).toBe(textOf(SPEC));
    wait.resolve('# Spec, edited');
    await settle();
    expect(file.text.value).toBe('# Spec, edited');
    expect(els.body.value.scrollTop).toBe(250);
  });

  it('keeps the text on screen when a reload fails', async () => {
    const file = useDocumentFile(doc, els);
    await settle();
    fake.getFile = vi.fn(async () => {
      throw { message: 'Not found' };
    });
    fake.refreshed.value++;
    await settle();
    expect(file.text.value).toBe(textOf(SPEC));
    expect(file.failure.value).toBeNull();
  });

  it('drops an answer that a newer load overtook', async () => {
    const first = deferred();
    fake.getFile = vi.fn(() => first.promise);
    const file = useDocumentFile(doc, els);
    fake.getFile = vi.fn(async () => '# Plan');
    doc.value = PLAN;
    await settle();
    first.resolve('# Spec');
    await settle();
    expect(file.text.value).toBe('# Plan');
  });

  it('focuses its heading when the reader opened it', async () => {
    useDocumentFile(doc, { ...els, focus: true });
    await nextTick();
    expect(els.title.value.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('leaves the focus alone when it opened with its ticket', async () => {
    useDocumentFile(doc, els);
    await nextTick();
    expect(els.title.value.focus).not.toHaveBeenCalled();
  });
});
