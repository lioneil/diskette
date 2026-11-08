<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';

/** A small icon with a number beside it, such as a ticket's comment count. The `icon` slot draws the glyph. */
defineProps({
  /** The number to show. */
  count: { type: Number, required: true },
  /** What the number counts, written out for a screen reader and the tooltip, such as `3 comments`. */
  label: { type: String, required: true },
});
</script>

<template>
  <Flex tag="span" inline align="center" gap="x-small" class="count-stat" :title="label">
    <slot name="icon" />
    <Block tag="span" aria-hidden="true">{{ count }}</Block>
    <VisuallyHidden>{{ label }}</VisuallyHidden>
  </Flex>
</template>

<style scoped>
.count-stat {
  white-space: nowrap;
}
</style>
