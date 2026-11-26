import { describe, expect, it } from 'vitest';
import { makeGapProps } from '@/props/makeGapProps.js';

describe('makeGapProps', () => {
  it('declares gap', () => {
    const props = makeGapProps();
    expect(Object.keys(props)).toEqual(['gap']);
    expect(props.gap.type).toBe(String);
    expect(props.gap.default).toBe('default');
  });

  it('takes a default by name', () => {
    expect(makeGapProps({ gap: 'x-small' }).gap.default).toBe('x-small');
  });

  it('returns a fresh object each call', () => {
    makeGapProps().gap.default = 'large';
    expect(makeGapProps().gap.default).toBe('default');
  });
});
