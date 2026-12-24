<script setup>
import Flex from '@/components/containers/Flex.vue';

/**
 * The rows of a drop menu. A menu that scrolls its rows apart from its search field draws them in a scrolling list
 * with role `menu`; any other menu draws them with no element of its own, so they are drawn in the panel as they
 * always have been.
 */
defineProps({
  /** Whether the rows are drawn in their own scrolling list element with role `menu`. */
  scrolls: { type: Boolean, default: false },
  /** The accessible name of the list, bound when it scrolls. */
  ariaLabel: { type: String, default: '' },
});
</script>

<template>
  <Flex
    v-if="scrolls"
    :aria-label="ariaLabel || undefined"
    class="drop-menu-list"
    direction="column"
    gap="none"
    role="menu"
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
