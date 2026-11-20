// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true }),
}));

const cart = {
  code: 'SPRINT-0003',
  name: 'Cart',
  state: 'planned',
  start: '2026-11-15',
  end: '2026-11-28',
  goal: 'Fewer bugs.',
  hash: 'h1',
};

async function load() {
  vi.resetModules();
  api.listSprints.mockResolvedValue([cart]);
  const { useSprintDialog } = await import('@/composables/useSprintDialog.js');
  const { useToast } = await import('@/composables/useToast.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  return { dialog: useSprintDialog(), toasts: useToast().toasts, sprints: useSprints().sprints };
}

const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick();
};

describe('the sprint dialog', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    document.body.innerHTML = '';
  });

  it('suggests a two-week sprint from today for a new plan', async () => {
    vi.useFakeTimers({ now: new Date(2026, 10, 2, 9, 30), toFake: ['Date'] });
    const { dialog } = await load();
    dialog.open();
    expect(dialog.form.value.start).toBe('2026-11-02');
    expect(dialog.form.value.end).toBe('2026-11-15');
    vi.useRealTimers();
  });

  it('refuses a blank name without sending anything', async () => {
    const { dialog } = await load();
    dialog.open();
    await dialog.submit();
    expect(dialog.error.value).toBe('Sprint name is required');
    expect(api.createSprint).not.toHaveBeenCalled();
    expect(dialog.isOpen.value).toBe(true);
  });

  it('refuses a cleared End on the active sprint without sending anything', async () => {
    const { dialog } = await load();
    dialog.open({ ...cart, state: 'active' });
    dialog.form.value.end = '';
    await dialog.submit();
    expect(dialog.endError.value).toBe('End date is required');
    expect(api.editSprint).not.toHaveBeenCalled();
    expect(dialog.isOpen.value).toBe(true);
  });

  it('refuses a cleared Start on the active sprint without sending anything', async () => {
    const { dialog } = await load();
    dialog.open({ ...cart, state: 'active' });
    dialog.form.value.start = '';
    await dialog.submit();
    expect(dialog.startError.value).toBe('Start date is required');
    expect(dialog.endError.value).toBe('');
    expect(api.editSprint).not.toHaveBeenCalled();
    expect(dialog.isOpen.value).toBe(true);
  });

  it('marks a cleared Start and a cleared End together', async () => {
    const { dialog } = await load();
    dialog.open({ ...cart, state: 'active' });
    dialog.form.value.start = '';
    dialog.form.value.end = '';
    await dialog.submit();
    expect(dialog.startError.value).toBe('Start date is required');
    expect(dialog.endError.value).toBe('End date is required');
    expect(api.editSprint).not.toHaveBeenCalled();
  });

  it('still saves a cleared Start on a planned sprint', async () => {
    api.editSprint.mockResolvedValue({ ...cart, start: '' });
    const { dialog } = await load();
    dialog.open(cart);
    dialog.form.value.start = '';
    await dialog.submit();
    expect(dialog.startError.value).toBe('');
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { start: '' }, 'h1');
  });

  it('sends a changed start on the active sprint with the hash it opened with', async () => {
    const active = { ...cart, state: 'active' };
    api.editSprint.mockResolvedValue({ ...active, start: '2026-11-14' });
    const { dialog } = await load();
    dialog.open(active);
    dialog.form.value.start = '2026-11-14';
    await dialog.submit();
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { start: '2026-11-14' }, 'h1');
  });

  it('marks a blank name and a cleared End together', async () => {
    const { dialog } = await load();
    dialog.open({ ...cart, state: 'active' });
    dialog.form.value.name = ' ';
    dialog.form.value.end = '';
    await dialog.submit();
    expect(dialog.error.value).toBe('Sprint name is required');
    expect(dialog.endError.value).toBe('End date is required');
    expect(api.editSprint).not.toHaveBeenCalled();
  });

  it('still saves a cleared End on a planned sprint', async () => {
    api.editSprint.mockResolvedValue({ ...cart, end: '' });
    const { dialog } = await load();
    dialog.open(cart);
    dialog.form.value.end = '';
    await dialog.submit();
    expect(dialog.endError.value).toBe('');
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { end: '' }, 'h1');
  });

  it('clears the Start and End messages when the dialog opens again', async () => {
    const { dialog } = await load();
    dialog.open({ ...cart, state: 'active' });
    dialog.form.value.start = '';
    dialog.form.value.end = '';
    await dialog.submit();
    dialog.open({ ...cart, state: 'active' });
    expect(dialog.startError.value).toBe('');
    expect(dialog.endError.value).toBe('');
  });

  it('plans a sprint from the filled fields only, closes, and focuses the new group', async () => {
    document.body.innerHTML = '<article data-group="SPRINT-0004"><button data-chevron></button></article>';
    api.createSprint.mockResolvedValue({ code: 'SPRINT-0004' });
    const { dialog } = await load();
    dialog.open();
    dialog.form.value.name = ' Next ';
    dialog.form.value.start = '';
    dialog.form.value.end = '2026-12-14';
    await dialog.submit();
    await settle();
    expect(api.createSprint).toHaveBeenCalledWith({ name: 'Next', end: '2026-12-14' });
    expect(dialog.isOpen.value).toBe(false);
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });

  it('edits only the fields that changed, with the hash it opened with', async () => {
    api.editSprint.mockResolvedValue({ ...cart, end: '2026-11-29' });
    const { dialog } = await load();
    dialog.open(cart);
    expect(dialog.title.value).toBe('Edit SPRINT-0003');
    expect(dialog.form.value).toEqual({ name: 'Cart', start: '2026-11-15', end: '2026-11-28', goal: 'Fewer bugs.' });
    dialog.form.value.end = '2026-11-29';
    await dialog.submit();
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { end: '2026-11-29' }, 'h1');
  });

  it('closes without a request when nothing changed', async () => {
    const { dialog } = await load();
    dialog.open(cart);
    await dialog.submit();
    expect(api.editSprint).not.toHaveBeenCalled();
    expect(dialog.isOpen.value).toBe(false);
  });

  it('locks the dates a closed sprint locks, and requires both dates of an active sprint', async () => {
    const { dialog } = await load();
    const flags = () => [
      dialog.isStartLocked.value,
      dialog.isEndLocked.value,
      dialog.isStartRequired.value,
      dialog.isEndRequired.value,
    ];
    dialog.open(cart);
    expect(flags()).toEqual([false, false, false, false]);
    dialog.open({ ...cart, state: 'active' });
    expect(flags()).toEqual([false, false, true, true]);
    dialog.open({ ...cart, state: 'closed' });
    expect(flags()).toEqual([true, true, false, false]);
  });

  it('keeps the dialog and its values when the server refuses a change', async () => {
    api.editSprint.mockRejectedValue(Object.assign(new Error('end is before start'), { status: 422 }));
    const { dialog, toasts } = await load();
    dialog.open(cart);
    dialog.form.value.end = '2026-11-01';
    await dialog.submit();
    expect(dialog.isOpen.value).toBe(true);
    expect(dialog.form.value.end).toBe('2026-11-01');
    expect(toasts.value.at(-1)).toMatchObject({ message: 'end is before start', kind: 'warning' });
  });

  it('shows the conflict notice on a 409 and keeps the typed values', async () => {
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    const { dialog } = await load();
    dialog.open(cart);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    expect(dialog.conflict.value).toEqual({ hash: 'h2' });
    expect(dialog.form.value.goal).toBe('Mine.');
  });

  it('keeps the typed values with the hash from the conflict', async () => {
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    api.editSprint.mockResolvedValueOnce({ ...cart, goal: 'Mine.' });
    const { dialog } = await load();
    dialog.open(cart);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    await dialog.keepMine();
    expect(api.editSprint).toHaveBeenLastCalledWith('SPRINT-0003', { goal: 'Mine.' }, 'h2');
    expect(dialog.conflict.value).toBeNull();
    expect(dialog.isOpen.value).toBe(false);
  });

  it('clears the field messages when Take theirs refills the form', async () => {
    const active = { ...cart, state: 'active' };
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    const { dialog } = await load();
    dialog.open(active);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    dialog.form.value.name = '';
    dialog.form.value.start = '';
    dialog.form.value.end = '';
    await dialog.submit();
    expect(dialog.error.value).toBe('Sprint name is required');
    expect(dialog.startError.value).toBe('Start date is required');
    expect(dialog.endError.value).toBe('End date is required');
    api.listSprints.mockResolvedValue([{ ...active, hash: 'h2' }]);
    await dialog.takeTheirs();
    expect(dialog.error.value).toBe('');
    expect(dialog.startError.value).toBe('');
    expect(dialog.endError.value).toBe('');
    expect(dialog.form.value.name).toBe('Cart');
    expect(dialog.form.value.end).toBe('2026-11-28');
  });

  it('clears the End message once End is set again', async () => {
    const { dialog } = await load();
    dialog.open({ ...cart, state: 'active' });
    dialog.form.value.name = '';
    dialog.form.value.end = '';
    await dialog.submit();
    expect(dialog.endError.value).toBe('End date is required');
    dialog.form.value.end = '2026-11-23';
    await dialog.submit();
    expect(dialog.endError.value).toBe('');
    expect(dialog.error.value).toBe('Sprint name is required');
    expect(api.editSprint).not.toHaveBeenCalled();
  });

  it('refills the form from the sprint on disk when taking theirs', async () => {
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    const { dialog, sprints } = await load();
    dialog.open(cart);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    api.listSprints.mockResolvedValue([{ ...cart, name: 'Cart v2', hash: 'h2' }]);
    await dialog.takeTheirs();
    expect(sprints.value[0].name).toBe('Cart v2');
    expect(dialog.form.value.name).toBe('Cart v2');
    expect(dialog.conflict.value).toBeNull();
    api.editSprint.mockResolvedValueOnce(cart);
    dialog.form.value.goal = 'Mine again.';
    await dialog.submit();
    expect(api.editSprint).toHaveBeenLastCalledWith('SPRINT-0003', { goal: 'Mine again.' }, 'h2');
  });
});
