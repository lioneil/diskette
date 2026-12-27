<script setup>
// A field that takes files. It has no look of its own: the owner hides it and opens its picker with a click(). The
// accessible name is the aria-label attribute, and the change and cancel events are the input's own.
const props = defineProps({
  /** The types the picker offers, as the input's accept attribute takes them. */
  accept: { type: String, default: '' },
  /** Whether several files may be picked at once. */
  multiple: { type: Boolean, default: false },
});
</script>

<template>
  <input :accept="props.accept || undefined" :multiple="props.multiple" type="file" />
</template>
