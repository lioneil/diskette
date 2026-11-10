import { reactive } from 'vue';
import { describe, expect, it } from 'vitest';
import { useVariant } from '@/composables/useVariant.js';

describe('useVariant', () => {
  it('names the class from the component name and the variant', () => {
    const { variantClass } = useVariant({ color: 'default', variant: 'soft' }, 'button');
    expect(variantClass.value).toBe('button-variant-soft');
  });

  it('selects the color through the data-color attribute', () => {
    const { colorAttrs } = useVariant({ color: 'error', variant: 'solid' }, 'button');
    expect(colorAttrs.value).toEqual({ 'data-color': 'error' });
  });

  it('follows the props when they change', () => {
    const props = reactive({ color: 'info', variant: 'ghost' });
    const { variantClass, colorAttrs } = useVariant(props, 'badge');
    props.variant = 'outline';
    props.color = 'warning';
    expect(variantClass.value).toBe('badge-variant-outline');
    expect(colorAttrs.value).toEqual({ 'data-color': 'warning' });
  });
});
