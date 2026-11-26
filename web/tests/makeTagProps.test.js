import { describe, expect, it } from 'vitest';
import { makeTagProps } from '@/props/makeTagProps.js';

describe('makeTagProps', () => {
  it('declares tag', () => {
    const props = makeTagProps();
    expect(Object.keys(props)).toEqual(['tag']);
    expect(props.tag.type).toBe(String);
    expect(props.tag.default).toBe('div');
  });

  it('takes a default by name', () => {
    const props = makeTagProps({ tag: 'section' });
    expect(props.tag.default).toBe('section');
    expect(props.tag.type).toBe(String);
  });

  it('ignores a default it does not declare', () => {
    expect(Object.keys(makeTagProps({ gap: 'small' }))).toEqual(['tag']);
  });

  it('returns a fresh object each call', () => {
    makeTagProps().tag = null;
    expect(makeTagProps().tag.default).toBe('div');
  });
});
