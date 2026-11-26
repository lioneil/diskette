<script setup>
import { useId } from 'vue';
import CardHeader from '@/components/containers/CardHeader.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * A card: a sheet with a border and the card radius. A `title` draws the card's `CardHeader` first. The default slot
 * takes `CardBody` and `CardFooter`, or any content, and receives `{ titleId }`, the header's id (`undefined` with no
 * title), for a control the title names. Attributes such as `aria-label`, `class` or `data-*` reach the sheet's element.
 */
const props = defineProps({
  ...makeTagProps(),
  /** The title of the card, which the card draws in a `CardHeader` before its content. */
  title: { type: String, default: '' },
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

const titleId = useId();
</script>

<template>
  <Sheet :tag="props.tag" :bg-color="props.bgColor" :border="props.border" :rounded="props.rounded">
    <CardHeader v-if="props.title" :id="titleId" :title="props.title" />
    <slot :title-id="props.title ? titleId : undefined" />
  </Sheet>
</template>
