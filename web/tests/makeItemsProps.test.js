import { describe, expect, it } from 'vitest';
import { makeItemsProps } from '@/props/makeItemsProps.js';

describe('makeItemsProps', () => {
  it('declares the shared props with a title and a value key', () => {
    const props = makeItemsProps();
    expect(Object.keys(props)).toEqual(['items', 'itemTitle', 'itemValue']);
    expect(props.items.required).toBe(true);
    expect(props.itemTitle.default).toBe('title');
    expect(props.itemValue.default).toBe('value');
  });

  it('changes only the default an override names', () => {
    const props = makeItemsProps({ itemValue: { default: 'code' } });
    expect(props.itemValue.default).toBe('code');
    expect(props.itemValue.type).toBe(String);
    expect(props.itemTitle.default).toBe('title');
  });

  it('keeps items required unless the override says otherwise', () => {
    expect(makeItemsProps({ items: { type: Array } }).items.required).toBe(true);
    expect(makeItemsProps({ items: { type: Array, required: false } }).items.required).toBe(false);
  });
});
