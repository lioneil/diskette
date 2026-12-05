import { describe, expect, it } from 'vitest';
import { makeSearchableProps } from '@/props/makeSearchableProps.js';

describe('makeSearchableProps', () => {
  it('declares searchable and searchAriaLabel', () => {
    const props = makeSearchableProps();
    expect(Object.keys(props)).toEqual(['searchable', 'searchAriaLabel']);
    expect(props.searchable.type).toBe(Boolean);
    expect(props.searchable.default).toBe(false);
    expect(props.searchAriaLabel.type).toBe(String);
    expect(props.searchAriaLabel.default).toBe('');
  });

  it('takes a default by name', () => {
    const props = makeSearchableProps({ searchAriaLabel: 'Search epics' });
    expect(props.searchAriaLabel.default).toBe('Search epics');
    expect(props.searchable.default).toBe(false);
  });

  it('returns a fresh object each call', () => {
    makeSearchableProps().searchable.default = true;
    expect(makeSearchableProps().searchable.default).toBe(false);
  });
});
