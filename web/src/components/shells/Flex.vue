<script setup>
/**
 * A flex container: its children in a row or a column, with a gap between them.
 */
defineProps({
  /** The element to render, such as `nav` or `ul`. */
  as: { type: String, default: 'div' },
  /** `row` or `column`. */
  direction: { type: String, default: 'row' },
  /** The space between the children, a CSS length such as `2px`. */
  gap: { type: String, default: undefined },
});
</script>

<template>
  <component :is="as" class="dk-flex" :style="{ flexDirection: direction, gap }">
    <slot />
  </component>
</template>

<style scoped>
.dk-flex {
  display: flex;
}
</style>
