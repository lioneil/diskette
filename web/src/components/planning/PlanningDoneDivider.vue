<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Divider from '@/components/display/Divider.vue';

/**
 * The line above a group's first done row while Done last is on, so a sort that starts again in the done part does
 * not read as a broken one.
 */
defineProps({
  /** The done rows shown. */
  count: { type: Number, required: true },
});
</script>

<template>
  <Flex align="center" aria-hidden="true" class="planning-done-divider" gap="small">
    <Block class="planning-done-divider-label" tag="span">Done · {{ count }}</Block>
    <Divider class="planning-done-divider-line" />
  </Flex>
</template>

<style scoped>
.planning-done-divider {
  margin: 6px 8px 2px 36px;
}

.planning-done-divider-label {
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--text-dim);
}

.planning-done-divider-line {
  flex: 1;
}
</style>
