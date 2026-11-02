<script setup>
/**
 * A flex container: its children in a row or a column, with a gap between them.
 *
 * @typedef {Object} Props
 * @property {string} [as='div'] - The element to render, such as `nav` or `ul`.
 * @property {string} [direction='row'] - `row` or `column`.
 * @property {string} [gap] - The space between the children, a CSS length such as `2px`.
 */

/** @type {Props} */
defineProps({
  as: { type: String, default: 'div' },
  direction: { type: String, default: 'row' },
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
