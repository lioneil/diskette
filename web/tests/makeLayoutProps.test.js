import { describe, expect, it } from 'vitest';
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

describe('makeLayoutProps', () => {
  it('declares tag and gap', () => {
    const props = makeLayoutProps();
    expect(Object.keys(props)).toEqual(expect.arrayContaining(['tag', 'gap']));
    expect(props.tag.default).toBe('div');
    expect(props.tag.type).toBe(String);
    expect(props.gap.default).toBe('default');
    expect(props.gap.type).toBe(String);
  });

  it("adds the caller's own props after the shared ones", () => {
    expect(Object.keys(makeLayoutProps({ columns: { type: Number, default: 1 } }))).toEqual(['tag', 'gap', 'columns']);
  });

  it('lets an own prop replace a shared one', () => {
    expect(makeLayoutProps({ tag: { type: String, default: 'nav' } }).tag.default).toBe('nav');
  });

  it('returns only the shared props without an argument', () => {
    expect(Object.keys(makeLayoutProps())).toEqual(['tag', 'gap']);
  });
});
