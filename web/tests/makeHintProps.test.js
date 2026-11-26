import { describe, expect, it } from 'vitest';
import { makeHintProps } from '@/props/makeHintProps.js';

describe('makeHintProps', () => {
  it('declares hint', () => {
    const props = makeHintProps();
    expect(Object.keys(props)).toEqual(['hint']);
    expect(props.hint.type).toBe(String);
    expect(props.hint.default).toBe('');
  });

  it('takes a default by name', () => {
    expect(makeHintProps({ hint: 'Pick one' }).hint.default).toBe('Pick one');
  });

  it('returns a fresh object each call', () => {
    makeHintProps().hint.default = 'changed';
    expect(makeHintProps().hint.default).toBe('');
  });
});
