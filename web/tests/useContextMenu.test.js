// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { useContextMenu } from '@/composables/useContextMenu.js';

const setup = () => {
  const show = vi.fn();
  const anchor = { focus: vi.fn() };
  return { show, anchor, handlers: useContextMenu({ show }, anchor) };
};
const event = (extra = {}) => ({ preventDefault: vi.fn(), ...extra });

describe('the context menu gestures', () => {
  it('opens at the pointer on a right click and returns focus to the anchor', () => {
    const { show, anchor, handlers } = setup();
    const e = event({ clientX: 40, clientY: 90 });
    handlers.onContextmenu(e);
    expect(e.preventDefault).toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(anchor, anchor, { x: 40, y: 90 });
  });

  it('opens under the anchor on the Menu key and on Shift+F10, returning focus to the focused control', () => {
    const { show, anchor, handlers } = setup();
    const focused = document.createElement('button');
    document.body.appendChild(focused);
    focused.focus();
    const menuKey = event({ key: 'ContextMenu' });
    handlers.onKeydown(menuKey);
    expect(menuKey.preventDefault).toHaveBeenCalled();
    expect(show).toHaveBeenLastCalledWith(anchor, focused);
    handlers.onKeydown(event({ key: 'F10', shiftKey: true }));
    expect(show).toHaveBeenCalledTimes(2);
  });

  it('ignores any other key, and F10 without Shift', () => {
    const { show, handlers } = setup();
    handlers.onKeydown(event({ key: 'Enter' }));
    handlers.onKeydown(event({ key: 'F10', shiftKey: false }));
    expect(show).not.toHaveBeenCalled();
  });
});
