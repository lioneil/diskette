<script setup>
import Button from '@/components/controls/Button.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';

/** An icon button that opens an overflow menu. Other attributes pass to the `Button`. */
const props = defineProps({
  /** The accessible name of the button. */
  label: { type: String, required: true },
  /** Whether the menu it opens is open. */
  expanded: { type: Boolean, default: false },
});
</script>

<template>
  <Button icon :aria-label="props.label" aria-haspopup="menu" :aria-expanded="props.expanded">
    <IconEllipsis />
  </Button>
</template>
