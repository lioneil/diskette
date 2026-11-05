import { describe, expect, it } from 'vitest';
import { makeControlProps } from '@/props/makeControlProps.js';

describe('makeControlProps', () => {
  it('returns the five shared props with their defaults', () => {
    const props = makeControlProps();
    expect(Object.keys(props)).toEqual(['label', 'hint', 'errorMessages', 'hideDetails', 'disabled']);
    expect(props.label.default).toBe('');
    expect(props.hint.default).toBe('');
    expect(props.errorMessages.default).toBe('');
    expect(props.errorMessages.type).toEqual([String, Array]);
    expect(props.hideDetails.default).toBe(false);
    expect(props.disabled.default).toBe(false);
  });

  it("spreads the component's own props after the shared ones", () => {
    const props = makeControlProps({ rows: { type: Number, default: 3 } });
    expect(Object.keys(props)).toEqual(['label', 'hint', 'errorMessages', 'hideDetails', 'disabled', 'rows']);
  });

  it('lets an own prop override a shared one', () => {
    expect(makeControlProps({ label: { type: String, default: 'Name' } }).label.default).toBe('Name');
  });
});
