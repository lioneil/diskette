<script setup>
import Sheet from '@/components/containers/Sheet.vue';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * A card: a sheet with a border and the card radius. Its default slot takes `CardHeader`, `CardBody` and `CardFooter`,
 * or any content. Attributes such as `aria-label`, `class` or `data-*` reach the sheet's element.
 */
const props = defineProps({
  ...makeTagProps(),
  /** The fill of the card, from Sheet's neutral surfaces. */
  bgColor: {
    type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'sidebar' | 'primary-soft'>} */ (String),
    default: 'surface',
  },
  /** Which borders to draw: `true` for all sides, or one side: `t` top, `b` bottom, `s` inline start, `e` inline end. */
  border: {
    type: /** @type {import('vue').PropType<boolean | 't' | 'b' | 's' | 'e'>} */ ([Boolean, String]),
    default: true,
  },
  /** The corner radius, on the radius token scale. */
  rounded: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'icon-x-small' | 'control' | 'small' | 'button' | 'float' | 'default' | 'dialog' | 'x-large' | 'pill'>} */ (
      String
    ),
    default: 'default',
  },
});
</script>

<template>
  <Sheet :tag="props.tag" :bg-color="props.bgColor" :border="props.border" :rounded="props.rounded">
    <slot />
  </Sheet>
</template>
