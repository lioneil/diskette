import { reactive } from 'vue';
import { describe, expect, it } from 'vitest';
import { useVariant } from '@/composables/useVariant.js';

describe('useVariant', () => {
  it('names the class from the component name and the variant', () => {
    const { variantClass } = useVariant({ type: 'default', variant: 'soft' }, 'button');
    expect(variantClass.value).toBe('button-variant-soft');
  });

  it('selects the type through the data-type attribute', () => {
    const { typeAttrs } = useVariant({ type: 'error', variant: 'solid' }, 'button');
    expect(typeAttrs.value).toEqual({ 'data-type': 'error' });
  });

  it('follows the props when they change', () => {
    const props = reactive({ type: 'info', variant: 'ghost' });
    const { variantClass, typeAttrs } = useVariant(props, 'badge');
    props.variant = 'outline';
    props.type = 'warning';
    expect(variantClass.value).toBe('badge-variant-outline');
    expect(typeAttrs.value).toEqual({ 'data-type': 'warning' });
  });
});
