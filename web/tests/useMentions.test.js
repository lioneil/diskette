import { describe, expect, it } from 'vitest';
import { useMentions } from '@/composables/useMentions.js';

const { typedAfterAt, isInCode, mentionsIn } = useMentions();

describe('what opens the list', () => {
  it('gives the letters after an @ at the start, after a space or after an opening bracket', () => {
    expect(typedAfterAt('@')).toBe('');
    expect(typedAfterAt('ask @ad')).toBe('ad');
    expect(typedAfterAt('one\n@Ren')).toBe('Ren');
    expect(typedAfterAt('(@review-b')).toBe('review-b');
    expect(typedAfterAt('[@ñ')).toBe('ñ');
    expect(typedAfterAt('{@2')).toBe('2');
  });

  it('gives nothing in an address or a path, or once the word has ended', () => {
    expect(typedAfterAt('mail ada@')).toBeNull();
    expect(typedAfterAt('node_modules/@ti')).toBeNull();
    expect(typedAfterAt('@@')).toBeNull();
    expect(typedAfterAt('@ada ')).toBeNull();
    expect(typedAfterAt('no mention')).toBeNull();
  });
});

describe('code', () => {
  it('is what follows an open backtick or fence', () => {
    expect(isInCode('`x @')).toBe(true);
    expect(isInCode('`a`` @')).toBe(true);
    expect(isInCode('``a ` @')).toBe(true);
    expect(isInCode('```\ncode\n\n@')).toBe(true);
    expect(isInCode('~~~\n@')).toBe(true);
    expect(isInCode('````\n```\n@')).toBe(true);
  });

  it('is over behind the closing run', () => {
    expect(isInCode('`x` @')).toBe(false);
    expect(isInCode('```\ncode\n```\n@')).toBe(false);
    expect(isInCode('~~~\ncode\n~~~~\n@')).toBe(false);
    expect(isInCode('`` ` `` @')).toBe(false);
  });

  it('is not what follows a lone backtick once its paragraph has ended, or a short tilde run', () => {
    expect(isInCode('press ` to run\n\n@')).toBe(false);
    expect(isInCode('about ~5 @')).toBe(false);
  });
});

describe('which handles are mentions', () => {
  const team = ['ada', 'review-bot'];
  const found = (text) => mentionsIn(text, team).map(({ from, to }) => text.slice(from, to));

  it('covers the @ and a whole handle on the team, without trailing hyphens', () => {
    expect(found('@ada, then (@review-bot) and @ada-.')).toEqual(['@ada', '@review-bot', '@ada']);
  });

  it('leaves out a handle that is not on the team, and an address', () => {
    expect(found('@adam @bob @review mail@ada a.@ada _@ada @@ada @Ada')).toEqual([]);
  });
});
