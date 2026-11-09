import { describe, expect, it } from 'vitest';
import { useMerge } from '@/composables/useMerge.js';

const { merge } = useMerge();

describe('merging objects', () => {
  it('lets a later object win on the keys it sets and keeps the rest', () => {
    expect(merge({ a: 1, b: 2 }, { b: 3, c: 4 })).toEqual({ a: 1, b: 3, c: 4 });
  });

  it('merges the object literals under the same key', () => {
    const validator = () => true;
    const merged = merge({ type: { type: String, default: null, validator } }, { type: { default: 'info' } });
    expect(merged).toEqual({ type: { type: String, default: 'info', validator } });
  });

  it('replaces arrays, functions and constructors outright', () => {
    const first = () => 1;
    const second = () => 2;
    expect(merge({ list: [1, 2], fn: first, type: String }, { list: [3], fn: second, type: [String, Array] })).toEqual({
      list: [3],
      fn: second,
      type: [String, Array],
    });
  });

  it('leaves the objects passed in unchanged', () => {
    const base = { type: { default: null } };
    merge(base, { type: { default: 'info' } });
    expect(base).toEqual({ type: { default: null } });
  });

  it('skips a missing object', () => {
    expect(merge({ a: 1 }, undefined)).toEqual({ a: 1 });
  });
});
