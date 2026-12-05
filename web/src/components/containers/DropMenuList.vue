<script setup>
import Flex from '@/components/containers/Flex.vue';
import { makeSearchableProps } from '@/props/makeSearchableProps.js';

/**
 * The rows of a drop menu. A searchable menu draws them in a scrolling list with role `menu`, under its search field;
 * any other menu draws them with no element of its own, so they sit in the panel as they always have.
 */
defineProps({
  ...makeSearchableProps(),
  /** The accessible name of the list, bound when the menu is searchable. */
  ariaLabel: { type: String, default: '' },
});
</script>

<template>
  <Flex
    v-if="searchable"
    direction="column"
    gap="none"
    role="menu"
    :aria-label="ariaLabel || undefined"
    class="drop-menu-list"
  >
    <slot />
  </Flex>
  <slot v-else />
</template>

<style scoped>
.drop-menu-list {
  min-height: 0;
  overflow-y: auto;
}
</style>
