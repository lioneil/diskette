import { describe, expect, it } from 'vitest';
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

describe('makeTypeProps', () => {
  it('declares a type that is neutral by default', () => {
    expect(makeTypeProps().type.default).toBe(null);
  });

  it('accepts the five colors and no color', () => {
    const { validator } = makeTypeProps().type;
    for (const type of [null, 'primary', 'info', 'success', 'warning', 'error']) expect(validator(type)).toBe(true);
    expect(validator('danger')).toBe(false);
  });
});

describe('makeVariantProps', () => {
  it('declares a soft variant', () => {
    const props = makeVariantProps();
    expect(Object.keys(props)).toEqual(['variant']);
    expect(props.variant.default).toBe('soft');
  });
});
