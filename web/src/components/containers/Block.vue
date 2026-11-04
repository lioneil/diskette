<script setup>
const props = defineProps({
  /** The element to render, such as `section`, `nav` or `ul`. */
  tag: { type: String, default: 'div' },
});
</script>

<template>
  <component :is="props.tag" class="block"><slot /></component>
</template>
