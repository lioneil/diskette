<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';

/** A small icon with a number beside it, such as a ticket's comment count. The `icon` slot draws the glyph. */
defineProps({
  /** The number to show. */
  count: { type: Number, required: true },
  /**
   * The accessible name, which a caller writes as `aria-label`, written as hidden text and shown as the tooltip, such
   * as `3 comments`.
   */
  ariaLabel: { type: String, required: true },
});
</script>

<template>
  <Flex :title="ariaLabel" align="center" class="count-stat" gap="x-small" inline tag="span">
    <slot name="icon" />
    <Block aria-hidden="true" tag="span">{{ count }}</Block>
    <VisuallyHidden>{{ ariaLabel }}</VisuallyHidden>
  </Flex>
</template>

<style scoped>
.count-stat {
  white-space: nowrap;
}
</style>
