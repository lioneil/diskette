import { describe, expect, it } from 'vitest';
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

describe('makeTypeProps', () => {
  it('declares a type that is default by default', () => {
    expect(makeTypeProps().type.default).toBe('default');
  });

  it('accepts the five colors and the neutral default', () => {
    const { validator } = makeTypeProps().type;
    for (const type of ['default', 'primary', 'info', 'success', 'warning', 'error'])
      expect(validator(type)).toBe(true);
    expect(validator('danger')).toBe(false);
  });
});

describe('makeVariantProps', () => {
  it('declares a soft variant', () => {
    const props = makeVariantProps();
    expect(Object.keys(props)).toEqual(['variant']);
    expect(props.variant.default).toBe('soft');
  });

  it('accepts the five variants and rejects any other', () => {
    const { validator } = makeVariantProps().variant;
    for (const variant of ['solid', 'soft', 'outline', 'ghost', 'plain']) expect(validator(variant)).toBe(true);
    for (const variant of ['link', 'tonal', 'depressed']) expect(validator(variant)).toBe(false);
  });

  it('takes its own default through the overrides and keeps the validator', () => {
    const { variant } = makeVariantProps({ variant: { default: 'ghost' } });
    expect(variant.default).toBe('ghost');
    expect(variant.validator('solid')).toBe(true);
  });
});
