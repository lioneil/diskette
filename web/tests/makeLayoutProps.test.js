import { describe, expect, it } from 'vitest';
import { makeLayoutProps } from '@/props/makeLayoutProps.js';
import { makeTagProps } from '@/props/makeTagProps.js';

describe('makeLayoutProps', () => {
  it('declares tag and gap', () => {
    const props = makeLayoutProps();
    expect(Object.keys(props)).toEqual(expect.arrayContaining(['tag', 'gap']));
    expect(props.tag.default).toBe('div');
    expect(props.tag.type).toBe(String);
    expect(props.gap.default).toBe('default');
    expect(props.gap.type).toBe(String);
  });

  it('takes tag from makeTagProps', () => {
    expect(makeLayoutProps().tag).toBe(makeTagProps().tag);
  });
});
