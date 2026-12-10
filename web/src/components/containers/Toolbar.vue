<script setup>
import { computed } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeTagProps } from '@/props/makeTagProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/**
 * A horizontal bar with a `prepend` slot at the start, a default slot in the middle and an `append` slot at the end. A side renders only when
 * its slot is given. Beside a wide window the two sides share the row equally, so the default slot stays centered; at phone width the sides
 * take their content's width and the default slot fills the rest.
 */

const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'solid' }),
  ...makeTagProps({ tag: 'header' }),
  /**
   * The fill of a solid bar of the `default` color, from Sheet's neutral surfaces. A bar with a contextual color ignores
   * it. `chrome` is the fill of the app bar and the page headers.
   */
  bgColor: {
    type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'sidebar' | 'chrome'>} */ (String),
    default: 'surface',
  },
  /** The size of the bar: `compact` is 48px tall, `default` is at least 55px tall with wider padding. */
  density: {
    type: /** @type {import('vue').PropType<'compact' | 'default'>} */ (String),
    default: 'default',
  },
});

/** The divider faces the content; a plain bar draws none. */
const divider = computed(() => (props.variant === 'plain' ? false : 'b'));
</script>

<template>
  <Sheet
    :tag="props.tag"
    :bg-color="props.bgColor"
    :color="props.color"
    :variant="props.variant"
    :border="divider"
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
