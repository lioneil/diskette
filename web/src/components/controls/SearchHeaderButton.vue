<script setup>
import IconSearch from '@/components/icons/IconSearch.vue';
import Button from './Button.vue';

/**
 * The icon button that opens a search header. Its click falls through to the button. The header focuses its element
 * and reads the icon's rect, which the field's magnifier flies from.
 */
const props = defineProps({
  /** The button's accessible name. */
  label: { type: String, required: true },
  /** The key that opens the search header, shown in the tooltip and announced to assistive technology. */
  shortcut: { type: String, default: null },
});
</script>

<template>
  <Button
    icon
    :aria-label="props.label"
    :title="props.shortcut ? `${props.label} (${props.shortcut})` : props.label"
    :aria-keyshortcuts="props.shortcut || undefined"
    data-component="SearchHeaderButton"
  >
    <IconSearch />
  </Button>
</template>
