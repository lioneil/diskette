<script setup>
import Flex from '@/components/containers/Flex.vue';

/** The header row of a drawer: a line of buttons and text with a rule under it, as tall as the board's header. */
</script>

<template>
  <Flex align="center" class="drawer-header" gap="small">
    <slot />
  </Flex>
</template>

<style scoped>
.drawer-header {
  flex-shrink: 0;
  min-height: 55px;
  padding: 0 10px 0 18px;
  border-bottom: 1px solid var(--border);
}

@media (max-width: 760px) {
  .drawer-header {
    min-height: 46px;
  }
}
</style>
