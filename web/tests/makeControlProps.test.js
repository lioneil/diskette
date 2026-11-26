import { describe, expect, it } from 'vitest';
import { makeControlProps } from '@/props/makeControlProps.js';

describe('makeControlProps', () => {
  it('returns the five shared props with their defaults', () => {
    const props = makeControlProps();
    expect(Object.keys(props)).toEqual(
      expect.arrayContaining(['label', 'hint', 'errorMessages', 'hideDetails', 'disabled']),
    );
    expect(Object.keys(props)).toHaveLength(5);
    expect(props.label.default).toBe('');
    expect(props.hint.default).toBe('');
    expect(props.errorMessages.default).toBe('');
    expect(props.errorMessages.type).toEqual([String, Array]);
    expect(props.hideDetails.default).toBe(false);
    expect(props.disabled.default).toBe(false);
  });

  it('passes each default to the factory that declares it', () => {
    const props = makeControlProps({ disabled: true, hint: 'Pick one', label: 'Status' });
    expect(props.disabled.default).toBe(true);
    expect(props.hint.default).toBe('Pick one');
    expect(props.label.default).toBe('Status');
  });

  it('returns a fresh object on each call', () => {
    expect(makeControlProps()).not.toBe(makeControlProps());
  });
});
