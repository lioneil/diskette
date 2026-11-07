<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

const props = defineProps({
  /** The element to render, such as `header` or `div`. */
  tag: { type: String, default: 'header' },
  /** The background of the bar, using the Sheet colors. */
  color: {
    type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'sidebar' | 'info' | 'success' | 'warning' | 'error'>} */ (
      String
    ),
    default: 'surface',
  },
  /** The size of the bar: `compact` is 48px tall, `default` is at least 55px tall with wider padding. */
  density: {
    type: /** @type {import('vue').PropType<'compact' | 'default'>} */ (String),
    default: 'default',
  },
});
</script>

<template>
  <Sheet :tag="props.tag" :color="props.color" border="b" :class="['toolbar', `toolbar-${props.density}`]">
    <Flex align="center" gap="default" class="toolbar-row">
      <Flex align="center" class="toolbar-prepend"><slot name="prepend" /></Flex>
      <slot />
      <Flex align="center" justify="end" class="toolbar-append"><slot name="append" /></Flex>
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
  height: 100%;
}

.toolbar-prepend,
.toolbar-append {
  flex: 1 1 0;
  min-width: 0;
}
</style>
