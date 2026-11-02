import { beforeEach, describe, expect, it, vi } from 'vitest';
import { completeSprint, createSprint, editSprint, startSprint } from '@/api/sprints.js';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const answer = (body, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

describe('the sprint write calls', () => {
  beforeEach(() => fetchMock.mockReset());

  it('plans a sprint with a POST of its fields', async () => {
    fetchMock.mockImplementation(() => answer({ code: 'SPRINT-0004' }, 201));
    expect(await createSprint({ name: 'Next', goal: 'Ship it.' })).toEqual({ code: 'SPRINT-0004' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/sprints');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ name: 'Next', goal: 'Ship it.' });
  });

  it('edits a sprint with a PATCH of the changed fields and the hash they started from', async () => {
    fetchMock.mockImplementation(() => answer({ code: 'SPRINT-0003' }));
    await editSprint('SPRINT-0003', { end: '2026-11-29' }, 'h1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/sprints/SPRINT-0003');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ end: '2026-11-29', expected_hash: 'h1' });
  });

  it('starts and completes a sprint with a POST and no body', async () => {
    fetchMock.mockImplementation(() => answer({ code: 'SPRINT-0003' }));
    await startSprint('SPRINT-0003');
    await completeSprint('SPRINT-0002');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/sprints/SPRINT-0003/start');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/sprints/SPRINT-0002/complete');
    expect(fetchMock.mock.calls.every(([, init]) => init.method === 'POST' && init.body === undefined)).toBe(true);
  });

  it('throws the server message with the status and the current hash on a conflict', async () => {
    fetchMock.mockImplementation(() =>
      answer({ error: { code: 'conflict', message: 'SPRINT-0003 changed since it was read', hash: 'h2' } }, 409),
    );
    await expect(editSprint('SPRINT-0003', { name: 'X' }, 'h1')).rejects.toMatchObject({ status: 409, hash: 'h2' });
  });
});
