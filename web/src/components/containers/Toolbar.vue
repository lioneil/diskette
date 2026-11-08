<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/**
 * A horizontal bar with a `prepend` slot at the start, a default slot in the middle and an `append` slot at the end. A side renders only when
 * its slot is given. Beside a wide window the two sides share the row equally, so the default slot stays centered; at phone width the sides
 * take their content's width and the default slot fills the rest.
 */

const props = defineProps(
  makeTypeProps(
    makeVariantProps({
      /** The element to render, such as `header` or `div`. */
      tag: { type: String, default: 'header' },
      /** The background of a neutral bar, using the Sheet colors. A bar with a `type` paints that type instead. */
      color: {
        type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'sidebar'>} */ (String),
        default: 'surface',
      },
      /** With a `type`: `soft`, `solid`, `outline` or `ghost`, as on the Sheet. */
      variant: {
        type: /** @type {import('vue').PropType<'soft' | 'solid' | 'outline' | 'ghost'>} */ (String),
        default: 'soft',
      },
      /** The size of the bar: `compact` is 48px tall, `default` is at least 55px tall with wider padding. */
      density: {
        type: /** @type {import('vue').PropType<'compact' | 'default'>} */ (String),
        default: 'default',
      },
    }),
  ),
);
</script>

<template>
  <Sheet
    :tag="props.tag"
    :color="props.color"
    :type="props.type"
    :variant="props.variant"
    border="b"
    :class="['toolbar', `toolbar-${props.density}`]"
  >
    <Flex align="center" gap="default" class="toolbar-row">
      <Flex v-if="$slots.prepend" align="center" class="toolbar-prepend"><slot name="prepend" /></Flex>
      <slot />
      <Flex v-if="$slots.append" align="center" justify="end" class="toolbar-append"><slot name="append" /></Flex>
    </Flex>
  </Sheet>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.toolbar-compact {
  height: 48px;
  padding-inline: 10px;
}

.toolbar-default {
  box-sizing: border-box;
  min-height: 55px;
  padding: 8px 22px;
}

.toolbar-row {
  flex: 1 1 auto;
}

.toolbar-prepend,
.toolbar-append {
  flex: 1 1 0;
  min-width: 0;
}

/* On a phone the sides take their content's width and the default slot the rest. */
@media (max-width: 760px) {
  .toolbar-prepend,
  .toolbar-append {
    flex: 0 0 auto;
  }
}
</style>
