<script setup>
import Flex from '@/components/containers/Flex.vue';

/**
 * The header row of a `Card`: its title, then anything in the slot. The root is a `Flex` lined up on the center with
 * a small gap; an `align`, `direction` or `gap` given to `CardHeader` reaches that `Flex`. A card's own class sets
 * another padding.
 */
const props = defineProps({
  /** The title of the card, drawn first in the row. */
  title: { type: String, default: '' },
});
</script>

<template>
  <Flex align="center" gap="small" class="card-header">
    <strong v-if="props.title" class="card-header-title">{{ props.title }}</strong>
    <slot />
  </Flex>
</template>

<style scoped>
:where(.card-header) {
  padding: var(--space-4) 18px var(--space-3);
}

.card-header-title {
  font-size: var(--fs-ui);
  font-weight: 600;
}

@media (max-width: 760px) {
  :where(.card-header) {
    padding: 14px 14px var(--space-3);
  }
}
</style>
