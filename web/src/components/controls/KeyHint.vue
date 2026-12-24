<script setup>
import Flex from '@/components/containers/Flex.vue';

/** A keyboard shortcut with what it does. The `keys` slot holds the key caps and the default slot the label. */
</script>

<template>
  <Flex align="center" class="key-hint" gap="small" inline tag="span">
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
