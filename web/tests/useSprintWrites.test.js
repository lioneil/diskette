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

async function load() {
  vi.resetModules();
  api.listSprints.mockResolvedValue([]);
  const { useSprintWrites } = await import('@/composables/useSprintWrites.js');
  const { useToast } = await import('@/composables/useToast.js');
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  return { writes: useSprintWrites(), toasts: useToast().toasts, heard: useAnnounce().message };
}

const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick();
};

describe('the sprint writes', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('plans a sprint, loads the lists again, toasts and announces it', async () => {
    api.createSprint.mockResolvedValue({ code: 'SPRINT-0004' });
    const { writes, toasts, heard } = await load();
    const saved = await writes.plan({ name: 'Next' });
    await settle();
    expect(api.createSprint).toHaveBeenCalledWith({ name: 'Next' });
    expect(saved.code).toBe('SPRINT-0004');
    expect(api.listSprints).toHaveBeenCalled();
    expect(toasts.value.at(-1)).toMatchObject({ message: 'Planned SPRINT-0004', kind: 'success' });
    expect(heard.value).toBe('Planned SPRINT-0004');
  });

  it('edits a sprint with the hash it was read with', async () => {
    api.editSprint.mockResolvedValue({ code: 'SPRINT-0003' });
    const { writes, toasts } = await load();
    await writes.edit('SPRINT-0003', { goal: 'More.' }, 'h1');
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { goal: 'More.' }, 'h1');
    expect(toasts.value.at(-1).message).toBe('Saved SPRINT-0003');
  });

  it('throws a conflict from an edit and toasts any other refusal', async () => {
    const { writes, toasts } = await load();
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    await expect(writes.edit('SPRINT-0003', {}, 'h1')).rejects.toMatchObject({ hash: 'h2' });
    api.editSprint.mockRejectedValueOnce(
      Object.assign(new Error('end 2026-11-01 is before start 2026-11-16'), { status: 422 }),
    );
    expect(await writes.edit('SPRINT-0003', {}, 'h1')).toBeNull();
    expect(toasts.value.at(-1)).toMatchObject({
      message: 'end 2026-11-01 is before start 2026-11-16',
      kind: 'warning',
    });
  });

  it('says how many points a started sprint committed', async () => {
    const { writes, toasts } = await load();
    api.startSprint.mockResolvedValueOnce({ code: 'SPRINT-0002', scope_points: 21 });
    await writes.start('SPRINT-0002');
    expect(toasts.value.at(-1).message).toBe('Started SPRINT-0002, 21 points committed');
    api.startSprint.mockResolvedValueOnce({ code: 'SPRINT-0003', scope_points: 1 });
    await writes.start('SPRINT-0003');
    expect(toasts.value.at(-1).message).toBe('Started SPRINT-0003, 1 point committed');
  });

  it('says where a completed sprint sent its open tickets, in the CLI wording', async () => {
    const { writes, toasts, heard } = await load();
    api.completeSprint.mockResolvedValueOnce({
      code: 'SPRINT-0002',
      done_points: 13,
      moved: [
        { code: 'A', to: 'SPRINT-0003' },
        { code: 'B', to: 'SPRINT-0003' },
        { code: 'C', to: 'SPRINT-0003' },
      ],
    });
    await writes.complete('SPRINT-0002');
    await settle();
    expect(toasts.value.at(-1).message).toBe('Completed SPRINT-0002: 13 points done, 3 tickets moved to SPRINT-0003');
    expect(heard.value).toBe('Completed SPRINT-0002, 3 tickets moved to SPRINT-0003');
    api.completeSprint.mockResolvedValueOnce({ code: 'SPRINT-0003', done_points: 1, moved: [{ code: 'D' }] });
    await writes.complete('SPRINT-0003');
    expect(toasts.value.at(-1).message).toBe('Completed SPRINT-0003: 1 point done, 1 ticket moved to the backlog');
    api.completeSprint.mockResolvedValueOnce({ code: 'SPRINT-0004', done_points: 0, moved: [] });
    await writes.complete('SPRINT-0004');
    expect(toasts.value.at(-1).message).toBe('Completed SPRINT-0004: 0 points done, no tickets moved');
  });

  it('plans a sprint and resolves once the newest list holds it, when a live reload overtook its own', async () => {
    api.createSprint.mockResolvedValue({ code: 'SPRINT-0004' });
    const { writes } = await load();
    const { useSprints } = await import('@/composables/useSprints.js');
    const { sprints, reloadSprints } = useSprints();
    let answerFirst;
    let answerSecond;
    api.listSprints.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
    api.listSprints.mockReturnValueOnce(new Promise((resolve) => (answerSecond = resolve)));
    const planned = writes.plan({ name: 'Next' }).then(() => sprints.value.map((sprint) => sprint.code));
    await new Promise((resolve) => setTimeout(resolve));
    reloadSprints();
    answerFirst([]);
    await new Promise((resolve) => setTimeout(resolve));
    answerSecond([{ code: 'SPRINT-0004', state: 'planned' }]);
    expect(await planned).toEqual(['SPRINT-0004']);
  });
});
