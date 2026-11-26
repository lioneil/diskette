import { describe, expect, it } from 'vitest';
import { makeItemsProps } from '@/props/makeItemsProps.js';

describe('makeItemsProps', () => {
  it('declares the shared props with a title and a value key', () => {
    const props = makeItemsProps();
    expect(Object.keys(props)).toEqual(['items', 'itemTitle', 'itemValue']);
    expect(props.items.required).toBeUndefined();
    expect(props.items.default()).toEqual([]);
    expect(props.itemTitle.default).toBe('title');
    expect(props.itemValue.default).toBe('value');
  });

  it('sets the defaults it is given by name', () => {
    const props = makeItemsProps({ itemTitle: 'label', itemValue: 'key' });
    expect(props.itemTitle.default).toBe('label');
    expect(props.itemValue.default).toBe('key');
    expect(props.itemTitle.type).toBe(String);
    expect(props.itemValue.type).toBe(String);
  });

  it('takes a typed items default', () => {
    const props = makeItemsProps({ items: () => null });
    expect(props.items.default()).toBeNull();
    expect(props.items.type).toBe(Array);
  });

  it('leaves the next call at the shared defaults', () => {
    makeItemsProps({ itemValue: 'code' });
    expect(makeItemsProps().itemValue.default).toBe('value');
  });
});
