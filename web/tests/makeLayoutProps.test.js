import { describe, expect, it } from 'vitest';
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

describe('makeLayoutProps', () => {
  it('declares tag and gap', () => {
    const props = makeLayoutProps();
    expect(Object.keys(props)).toEqual(['tag', 'gap']);
    expect(props.tag.default).toBe('div');
    expect(props.gap.default).toBe('default');
  });

  it('passes each default to the factory that declares it', () => {
    const props = makeLayoutProps({ tag: 'ul', gap: 'small' });
    expect(props.tag.default).toBe('ul');
    expect(props.gap.default).toBe('small');
  });

  it('keeps a default of undefined', () => {
    const props = makeLayoutProps({ tag: 'ul', gap: undefined });
    expect(props.tag.default).toBe('ul');
    expect(Object.keys(props)).toContain('gap');
    expect(props.gap.default).toBeUndefined();
  });

  it('returns a fresh object each call', () => {
    makeLayoutProps().tag.default = 'section';
    expect(makeLayoutProps().tag.default).toBe('div');
  });
});
