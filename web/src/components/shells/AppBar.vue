<script setup>
import Flex from '@/components/containers/Flex.vue';
import Toolbar from '@/components/containers/Toolbar.vue';

/**
 * The top bar of the layout, with three slots the layout fills.
 *
 * - `prepend` holds what sits at the start of the bar.
 * - The default slot holds what sits in the middle, centered beside a wide window.
 * - `append` holds what sits at the end of the bar.
 *
 * A side renders only when its slot is given.
 */
</script>

<template>
  <Toolbar tag="header" bg-color="sidebar" density="compact" class="app-bar">
    <template v-if="$slots.prepend" #prepend>
      <Flex align="center" gap="x-small" class="app-bar-start"><slot name="prepend" /></Flex>
    </template>
    <slot />
    <template v-if="$slots.append" #append>
      <Flex align="center" gap="x-small" class="app-bar-end"><slot name="append" /></Flex>
    </template>
  </Toolbar>
</template>

<style scoped>
.app-bar {
  flex-shrink: 0;
  position: relative;
  z-index: var(--z-sticky);
}

/* The sides may shrink below their content, so a long project name truncates with an ellipsis in place of running under the search trigger */
.app-bar-start,
.app-bar-end {
  min-width: 0;
}
</style>
