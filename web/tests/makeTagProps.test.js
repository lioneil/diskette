import { describe, expect, it } from 'vitest';
import { makeTagProps } from '@/props/makeTagProps.js';

describe('makeTagProps', () => {
  it('declares tag', () => {
    const props = makeTagProps();
    expect(Object.keys(props)).toEqual(['tag']);
    expect(props.tag.type).toBe(String);
    expect(props.tag.default).toBe('div');
  });

  it('returns a fresh object each call', () => {
    makeTagProps().tag = null;
    expect(makeTagProps().tag.default).toBe('div');
  });
});
