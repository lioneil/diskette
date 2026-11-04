// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return (await import('@/composables/useConfirmDialog.js')).useConfirmDialog();
}

describe('the confirm dialog request', () => {
  it('keeps the items it is asked to list', async () => {
    const confirm = await load();
    const items = [{ code: 'DEV-0001', title: 'One', points: 3 }];
    const answer = confirm.ask({ title: 'Complete?', message: 'Move 1 open ticket', action: 'Complete', items });
    expect(confirm.request.value.items).toEqual(items);
    confirm.confirm();
    expect(await answer).toBe(true);
  });

  it('lists nothing by default', async () => {
    const confirm = await load();
    const answer = confirm.ask({ title: 'Archive?', message: 'Sure?', action: 'Archive' });
    expect(confirm.request.value.items).toEqual([]);
    confirm.cancel();
    expect(await answer).toBe(false);
  });

  it('keeps the illustration, icon and subject it is given', async () => {
    const confirm = await load();
    const art = { name: 'Art' };
    const icon = { name: 'Icon' };
    const subject = { name: 'Sprint', badges: ['A'], text: '', facts: [], empty: 'None' };
    const answer = confirm.ask({ title: 'Start?', message: 'Sure?', action: 'Start', art, icon, subject });
    expect(confirm.request.value.art).toEqual(art);
    expect(confirm.request.value.icon).toEqual(icon);
    expect(confirm.request.value.subject).toEqual(subject);
    confirm.cancel();
    await answer;
  });

  it('has no illustration, icon or subject by default', async () => {
    const confirm = await load();
    const answer = confirm.ask({ title: 'Archive?', message: 'Sure?', action: 'Archive' });
    expect(confirm.request.value.art).toBeNull();
    expect(confirm.request.value.icon).toBeNull();
    expect(confirm.request.value.subject).toBeNull();
    confirm.cancel();
    await answer;
  });
});
