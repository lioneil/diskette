<script setup>
/** Text that a screen reader announces and the screen does not show. */
const props = defineProps({
  /** The element to render. */
  tag: { type: String, default: 'span' },
});
</script>

<template>
  <component :is="props.tag" class="visually-hidden"><slot /></component>
</template>

<style scoped>
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
</style>
