<script setup>
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * The small uppercase label over a group of rows, as in the sidebar and the dialogs. It keeps the sans face when it
 * is a heading, where the global heading rule would otherwise set it in the serif.
 */
defineProps({
  ...makeTagProps({ tag: 'p' }),
});
</script>

<template>
  <component :is="tag" class="section-label"><slot /></component>
</template>

<style scoped>
.section-label {
  margin: 0;
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--text-dim);
}
</style>
