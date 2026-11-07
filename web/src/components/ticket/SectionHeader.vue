<script setup>
import Flex from '@/components/containers/Flex.vue';

/** The heading of a ticket section: its title, an optional count and, in the actions slot, the section's buttons. */
const props = defineProps({
  /** The section's title. */
  title: { type: String, required: true },
  /** How many items the section holds; omitted draws no count. */
  count: { type: Number, default: undefined },
});
</script>

<template>
  <Flex tag="h5" align="center" gap="small" class="section-header">
    {{ props.title }}
    <em v-if="props.count !== undefined" class="section-header-count">{{ props.count }}</em>
    <slot name="actions" />
  </Flex>
</template>

<style scoped>
.section-header {
  margin: 0 0 10px;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text);
}
.section-header-count {
  font-style: normal;
  font-weight: 600;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
@media (max-width: 760px) {
  .section-header :slotted(*) {
    min-height: 28px;
  }
}
</style>
