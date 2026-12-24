<script setup>
/** The button in the head of a lane with its own sort, named after that sort, and the menu of choices it opens. */
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import { useLaneSort } from '@/composables/useLaneSort.js';

const props = defineProps({
  /** The lane's column name. */
  name: { type: String, required: true },
  /** The lane's shown title. */
  title: { type: String, required: true },
});

const { items, label, pick } = useLaneSort(
  () => props.name,
  () => props.title,
);
</script>

<template>
  <DropMenu :aria-label="`Sort ${title} by`" :items="items" :keep-open="false" role="menuitemradio" @pick="pick">
    <template #trigger="{ open, toggle }">
      <Button
        :aria-expanded="open"
        :aria-label="`Sorted by ${label}`"
        :title="`Sorted by ${label}`"
        aria-haspopup="menu"
        class="lane-sort-button"
        icon
        size="x-small"
        @click="toggle"
      >
        <IconArrowUpDown class="lane-sort-button-icon" size="small" />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
.lane-sort-button[aria-expanded='true'] {
  background: var(--hover);
}
/* The icon takes the colors, so the accent never competes with the button variant's own color rules */
.lane-sort-button-icon {
  /* Makes up for the smaller icon, so the button is as large as the ones beside it */
  margin: 2px;
  color: var(--accent);
  transition: color var(--dur-slow) var(--ease);
}
.lane-sort-button:is(:hover, :active, [aria-expanded='true']) .lane-sort-button-icon {
  color: var(--text);
}
</style>
