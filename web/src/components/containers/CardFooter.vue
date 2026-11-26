<script setup>
import Flex from '@/components/containers/Flex.vue';

/**
 * The action row of a `Card`. The root is a `Flex` that ends its items at the end; a `justify`, `direction` or `gap`
 * given to `CardFooter` reaches that `Flex`.
 */
</script>

<template>
  <Flex justify="end" class="card-footer"><slot /></Flex>
</template>

<style scoped>
:where(.card-footer) {
  padding: 0 18px var(--space-4);
}

@media (max-width: 760px) {
  :where(.card-footer) {
    padding: 0 14px 14px;
  }
}
</style>
