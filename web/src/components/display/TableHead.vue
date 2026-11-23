<script setup>
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';

const props = defineProps({
  /** Whether the heading rows are visually hidden and still read by assistive technology. */
  visuallyHidden: { type: Boolean, default: false },
});
</script>

<template>
  <component
    :is="props.visuallyHidden ? VisuallyHidden : 'thead'"
    :tag="props.visuallyHidden ? 'thead' : undefined"
    class="table-head"
  >
    <slot />
  </component>
</template>
