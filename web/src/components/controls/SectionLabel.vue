<script setup>
/**
 * The small uppercase label over a group of rows, as in the sidebar and the dialogs. It keeps the sans face when it
 * is a heading, where the global heading rule would otherwise set it in the serif.
 *
 * @typedef {Object} Props
 * @property {string} [tag] - The element it renders as: `p` by default, or a heading such as `h3` where it titles a
 *   section.
 */

/** @type {Props} */
defineProps({
  tag: { type: String, default: 'p' },
});
</script>

<template>
  <component :is="tag" class="section-label dk-section-label"><slot /></component>
</template>

<style scoped>
.dk-section-label {
  font-family: var(--font-sans);
  font-weight: 700;
  letter-spacing: 0.03em;
}
</style>
