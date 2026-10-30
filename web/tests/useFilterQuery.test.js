import { describe, expect, it } from 'vitest';
import { useFilterQuery } from '@/composables/useFilterQuery.js';

const NONE = '\u0000none';
const KEYS = ['type', 'priority', 'assignee', 'label', 'sprint'];
const { parseFilters, buildQuery, pickFilterQuery } = useFilterQuery(KEYS, NONE);

describe('buildQuery', () => {
  it('writes one indexed key per chosen value', () => {
    const q = buildQuery({ type: ['feature', 'bug'], priority: ['High'], assignee: [], label: [], sprint: [] });
    expect(q).toEqual({ 'type[0]': 'feature', 'type[1]': 'bug', 'priority[0]': 'High' });
  });

  it('writes none for the no-value choice', () => {
    expect(buildQuery({ assignee: [NONE, 'ana'] })).toEqual({ 'assignee[0]': 'none', 'assignee[1]': 'ana' });
  });

  it('is empty when nothing is chosen', () => {
    expect(buildQuery({ type: [], priority: [] })).toEqual({});
  });
});

describe('parseFilters', () => {
  it('round trips several filters, spaces and the none value included', () => {
    const filters = {
      type: ['feature', 'bug'],
      priority: ['High'],
      assignee: [NONE, 'ana'],
      label: ['needs review', 'ui'],
      sprint: [],
    };
    expect(parseFilters(buildQuery(filters))).toEqual(filters);
  });

  it('reads an empty query as no filters', () => {
    expect(parseFilters({})).toEqual({ type: [], priority: [], assignee: [], label: [], sprint: [] });
  });

  it('ignores unknown keys and keys without an index', () => {
    const f = parseFilters({ 'color[0]': 'red', type: 'bug', doc: 'spec', 'type[0]': 'feature' });
    expect(f.type).toEqual(['feature']);
    expect(Object.keys(f)).toEqual(KEYS);
  });

  it('orders values by index and drops repeats and empties', () => {
    const f = parseFilters({ 'type[1]': 'bug', 'type[0]': 'feature', 'type[2]': 'bug', 'type[3]': '' });
    expect(f.type).toEqual(['feature', 'bug']);
  });

  it('takes the first value when a key is repeated', () => {
    expect(parseFilters({ 'type[0]': ['a', 'b'] }).type).toEqual(['a']);
  });
});

describe('pickFilterQuery', () => {
  it('keeps only the filter keys', () => {
    expect(pickFilterQuery({ 'type[0]': 'bug', doc: 'spec', 'x[0]': 'y' })).toEqual({ 'type[0]': 'bug' });
  });
});
