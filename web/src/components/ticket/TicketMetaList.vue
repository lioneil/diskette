<script setup>
import { computed } from 'vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';

// The rows of the ticket's card: labels and values in one, two or three pairs per row, small text and centered cells.
const props = defineProps({
  /** The number of label and value pairs in a row. */
  columns: { type: /** @type {import('vue').PropType<1 | 2 | 3>} */ (Number), default: 2 },
});

const TEMPLATES = {
  1: '76px minmax(0, 1fr)',
  2: '64px minmax(0, 1fr) 64px minmax(0, 1fr)',
  3: '64px minmax(0, 1fr) 64px minmax(0, 1fr) 64px minmax(0, 1fr)',
};

const template = computed(() => TEMPLATES[props.columns] ?? TEMPLATES[2]);
</script>

<template>
  <DescriptionList
    size="small"
    align="center"
    gap="x-small"
    column-gap="small"
    :columns="template"
    class="ticket-meta-list"
  >
    <slot />
  </DescriptionList>
</template>

<style scoped>
/* The row height matches the field chip's, so the date rows keep the field rows' rhythm */
.ticket-meta-list {
  grid-auto-rows: minmax(28px, auto);
}

@media (max-width: 760px) {
  .ticket-meta-list {
    grid-auto-rows: minmax(34px, auto);
  }
}
</style>
