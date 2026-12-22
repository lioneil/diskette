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
  <DropMenu :items="items" role="menuitemradio" :keep-open="false" :aria-label="`Sort ${title} by`" @pick="pick">
    <template #trigger="{ open, toggle }">
      <Button
        icon
        size="x-small"
        class="lane-sort-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        :aria-label="`Sorted by ${label}`"
        :title="`Sorted by ${label}`"
        @click="toggle"
      >
        <IconArrowUpDown />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
/* Doubled, so it wins over the button variant's color and still gives way to its hover */
.lane-sort-button.lane-sort-button {
  color: var(--accent);
}
.lane-sort-button.lane-sort-button[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
</style>
