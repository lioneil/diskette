import { describe, expect, it, vi } from 'vitest';
import { useComposition } from '@/composables/useComposition.js';

describe('useComposition', () => {
  const { isComposing } = useComposition({});

  it('sees a composing key by isComposing or by keyCode 229', () => {
    expect(isComposing({ isComposing: true, keyCode: 13 })).toBe(true);
    expect(isComposing({ isComposing: false, keyCode: 229 })).toBe(true);
    expect(isComposing({ isComposing: false, keyCode: 13 })).toBe(false);
  });

  it('does nothing and leaves the default while composing', () => {
    const handler = vi.fn();
    const event = { isComposing: true, keyCode: 229, preventDefault: vi.fn() };
    useComposition({ enter: handler, escape: handler }).onEnter(event);
    useComposition({ enter: handler, escape: handler }).onEscape(event);
    expect(handler).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('prevents the default and runs the handler otherwise', () => {
    const handler = vi.fn();
    const event = { isComposing: false, keyCode: 13, preventDefault: vi.fn() };
    useComposition({ enter: handler }).onEnter(event);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });
});
