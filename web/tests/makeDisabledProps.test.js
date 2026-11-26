import { describe, expect, it } from 'vitest';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

describe('makeDisabledProps', () => {
  it('declares disabled', () => {
    const props = makeDisabledProps();
    expect(Object.keys(props)).toEqual(['disabled']);
    expect(props.disabled.type).toBe(Boolean);
    expect(props.disabled.default).toBe(false);
  });

  it('takes a default by name', () => {
    expect(makeDisabledProps({ disabled: true }).disabled.default).toBe(true);
  });

  it('returns a fresh object each call', () => {
    makeDisabledProps().disabled.default = true;
    expect(makeDisabledProps().disabled.default).toBe(false);
  });
});
