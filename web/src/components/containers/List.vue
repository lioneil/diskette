<script setup>
const props = defineProps({
  /** The element to render. */
  tag: { type: /** @type {import('vue').PropType<'ul' | 'ol'>} */ (String), default: 'ul' },
});
</script>

<template>
  <component :is="props.tag" class="list"><slot /></component>
</template>

<style scoped>
.list {
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
