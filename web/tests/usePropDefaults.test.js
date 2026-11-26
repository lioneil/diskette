import { describe, expect, it } from 'vitest';
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const validator = (v) => ['default', 'info'].includes(v);
const shared = {
  color: { type: String, default: 'default', validator },
  size: { type: String, default: 'small' },
};
const { applyDefaults } = usePropDefaults();

describe('usePropDefaults', () => {
  it('sets the default a key names and keeps its type and validator', () => {
    const { color } = applyDefaults(shared, { color: 'info' });
    expect(color.default).toBe('info');
    expect(color.type).toBe(String);
    expect(color.validator).toBe(validator);
  });

  it('keeps the default of a key the defaults leave out', () => {
    expect(applyDefaults(shared, { color: 'info' }).size.default).toBe('small');
  });

  it('sets a null default', () => {
    expect(applyDefaults(shared, { color: null }).color.default).toBeNull();
  });

  it('returns fresh props each call', () => {
    applyDefaults(shared).color.default = 'x';
    expect(applyDefaults(shared).color.default).toBe('default');
    expect(shared.color.default).toBe('default');
  });

  it('ignores a key no prop declares', () => {
    expect(Object.keys(applyDefaults(shared, { other: 1 }))).toEqual(['color', 'size']);
  });
});
