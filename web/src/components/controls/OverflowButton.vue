<script setup>
import Button from '@/components/controls/Button.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';

/**
 * An icon button that opens an overflow menu. A caller names it with `aria-label`, and other attributes pass to the
 * `Button`.
 */
const props = defineProps({
  /** Whether the menu it opens is open. */
  expanded: { type: Boolean, default: false },
});
</script>

<template>
  <Button icon aria-haspopup="menu" :aria-expanded="props.expanded">
    <IconEllipsis />
  </Button>
</template>
