import { describe, expect, it, vi } from 'vitest';

const sentinel = vi.hoisted(() => ({ type: String, default: 'div' }));
vi.mock('@/props/makeTagProps.js', () => ({ makeTagProps: () => ({ tag: sentinel }) }));

const { makeLayoutProps } = await import('@/props/makeLayoutProps.js');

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
    expect(makeLayoutProps().tag).toBe(sentinel);
  });
});
