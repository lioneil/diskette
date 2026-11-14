import { describe, expect, it } from 'vitest';
import { useStepSelect } from '@/composables/useStepSelect.js';

const { stepTarget } = useStepSelect();

const item = (key, extra = {}) => ({ key, label: key, ...extra });
const menu = (current) => ['a', 'b', 'c'].map((k) => item(k, { checked: k === current }));

describe('stepTarget', () => {
  it('moves to the next and the previous item', () => {
    expect(stepTarget(menu('b'), 'ArrowDown').key).toBe('c');
    expect(stepTarget(menu('b'), 'ArrowUp').key).toBe('a');
  });

  it('stops at the ends instead of wrapping', () => {
    expect(stepTarget(menu('c'), 'ArrowDown')).toBeNull();
    expect(stepTarget(menu('a'), 'ArrowUp')).toBeNull();
  });

  it('goes to the first and last item with Home and End', () => {
    expect(stepTarget(menu('b'), 'Home').key).toBe('a');
    expect(stepTarget(menu('b'), 'End').key).toBe('c');
    expect(stepTarget(menu('a'), 'Home')).toBeNull();
  });

  it('skips disabled items and rows that are not choices', () => {
    const items = [
      item('open', { role: 'menuitem' }),
      item('a', { checked: true }),
      item('b', { disabled: true }),
      item('c'),
    ];
    expect(stepTarget(items, 'ArrowDown').key).toBe('c');
    expect(stepTarget(items, 'ArrowUp')).toBeNull();
    expect(stepTarget(items, 'Home')).toBeNull();
  });

  it('skips rows marked skipStep', () => {
    const items = [
      item('order', { checked: true }),
      item('priority'),
      item('asc', { skipStep: true }),
      item('desc', { skipStep: true }),
      item('last', { role: 'menuitemcheckbox' }),
    ];
    expect(stepTarget(items, 'End').key).toBe('priority');
    expect(
      stepTarget(
        items.map((it) => ({ ...it, checked: it.key === 'priority' })),
        'ArrowDown',
      ),
    ).toBeNull();
  });

  it('starts from an end when nothing is chosen', () => {
    expect(stepTarget(menu(''), 'ArrowDown').key).toBe('a');
    expect(stepTarget(menu(''), 'ArrowUp').key).toBe('c');
  });

  it('can choose the empty key', () => {
    const items = [item('x', { checked: true }), item('')];
    expect(stepTarget(items, 'ArrowDown').key).toBe('');
  });

  it('ignores other keys', () => {
    expect(stepTarget(menu('a'), 'a')).toBeNull();
  });
});
