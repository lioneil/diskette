<script setup>
import Flex from '@/components/containers/Flex.vue';

/** A keyboard shortcut with what it does. The `keys` slot holds the key caps and the default slot the label. */
</script>

<template>
  <Flex tag="span" inline align="center" gap="small" class="key-hint">
    <slot name="keys" />
    <slot />
  </Flex>
</template>

<style scoped>
.key-hint {
  font-size: 12px;
  color: var(--text-dim);
}
</style>
