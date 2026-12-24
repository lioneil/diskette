<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';

// The inside of a field chip: an optional glyph in a fixed box, then the value cut with an ellipsis when it is long.
</script>

<template>
  <Flex align="center" class="field-chip-content" gap="x-small" inline tag="span">
    <Flex v-if="$slots.prepend" align="center" class="field-chip-content-prepend" inline justify="center" tag="span">
      <slot name="prepend" />
    </Flex>
    <Block class="field-chip-content-value" tag="span"><slot /></Block>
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
