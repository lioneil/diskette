import { describe, expect, it } from 'vitest';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

describe('makeColorProps', () => {
  it('declares a color that is default by default', () => {
    expect(makeColorProps().color.default).toBe('default');
  });

  it('accepts the five colors and the neutral default', () => {
    const { validator } = makeColorProps().color;
    for (const color of ['default', 'primary', 'info', 'success', 'warning', 'error'])
      expect(validator(color)).toBe(true);
    expect(validator('danger')).toBe(false);
  });

  it('takes its own default by name and keeps the validator', () => {
    const { color } = makeColorProps({ color: 'info' });
    expect(color.default).toBe('info');
    expect(color.type).toBe(String);
    expect(color.validator('danger')).toBe(false);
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

  it('takes its own default by name and keeps the validator', () => {
    const { variant } = makeVariantProps({ variant: 'ghost' });
    expect(variant.type).toBe(String);
    expect(variant.default).toBe('ghost');
    expect(variant.validator('solid')).toBe(true);
  });

  it('leaves the next call at the shared default', () => {
    makeVariantProps({ variant: 'ghost' });
    expect(makeVariantProps().variant.default).toBe('soft');
  });
});
