<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';

/** The inside of a field chip: an optional glyph in a fixed box, then the value cut with an ellipsis when it is long. */
const props = defineProps({
  /** Whether the prepend slot is filled, which draws the glyph box. */
  prepend: { type: Boolean, default: false },
});
</script>

<template>
  <Flex tag="span" inline align="center" gap="x-small" class="field-chip-content">
    <Flex v-if="props.prepend" tag="span" inline align="center" justify="center" class="field-chip-content-prepend">
      <slot name="prepend" />
    </Flex>
    <Block tag="span" class="field-chip-content-value"><slot /></Block>
  </Flex>
</template>

<style scoped>
.field-chip-content {
  min-width: 0;
}
.field-chip-content-prepend {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: var(--field-chip-prepend-color, var(--text-dim));
}
.field-chip-content-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
