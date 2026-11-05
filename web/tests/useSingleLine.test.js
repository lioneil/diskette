// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { useSingleLine } from '@/composables/useSingleLine.js';

describe('useSingleLine', () => {
  it('turns line breaks and the space around them into one space', () => {
    const { flatten } = useSingleLine(() => {});
    expect(flatten('a\nb')).toBe('a b');
    expect(flatten('a \r\n\r\n b')).toBe('a b');
    expect(flatten('no breaks')).toBe('no breaks');
  });

  it('commits and blocks the edit on a line break', () => {
    const commit = vi.fn();
    const { beforeInput } = useSingleLine(commit);
    for (const inputType of ['insertLineBreak', 'insertParagraph']) {
      const event = { inputType, preventDefault: vi.fn() };
      beforeInput(event);
      expect(event.preventDefault).toHaveBeenCalled();
    }
    expect(commit).toHaveBeenCalledTimes(2);
  });

  it('inserts pasted text with spaces for line breaks and tells v-model', () => {
    const { beforeInput } = useSingleLine(() => {});
    const el = document.createElement('textarea');
    el.value = 'xy';
    el.setSelectionRange(1, 1);
    const seen = vi.fn();
    el.addEventListener('input', seen);
    const event = {
      inputType: 'insertFromPaste',
      data: null,
      dataTransfer: { getData: () => 'a\nb' },
      target: el,
      preventDefault: vi.fn(),
    };
    beforeInput(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(el.value).toBe('xa by');
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('leaves a paste without a line break to the browser', () => {
    const { beforeInput } = useSingleLine(() => {});
    const event = {
      inputType: 'insertFromPaste',
      data: null,
      dataTransfer: { getData: () => 'ab' },
      preventDefault: vi.fn(),
    };
    beforeInput(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
