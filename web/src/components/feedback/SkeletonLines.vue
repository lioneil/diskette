<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

/** Loading lines, one per entry of widths. An empty width is the full width. */
defineProps({
  /** The width of each line, such as `92%`; an empty string is the full width. */
  widths: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: () => ['', '92%', '70%'] },
  /** Adds a taller line first. */
  title: { type: Boolean, default: false },
});
</script>

<template>
  <Flex class="skeleton-lines" direction="column" gap="small">
    <Sheet v-if="title" class="skeleton-lines-line skeleton-lines-title" rounded="x-small" />
    <Sheet
      v-for="(width, index) in widths"
      :key="index"
      :style="width ? { width } : null"
      class="skeleton-lines-line"
      rounded="x-small"
    />
  </Flex>
</template>

<style scoped>
.skeleton-lines-line {
  height: 11px;
  background: linear-gradient(100deg, var(--surface-2) 30%, var(--hover) 50%, var(--surface-2) 70%);
  background-size: 300% 100%;
  animation: skeleton-lines-shimmer 1.6s linear infinite;
}

.skeleton-lines-line.skeleton-lines-title {
  width: 70%;
  height: 24px;
}

@keyframes skeleton-lines-shimmer {
  from {
    background-position: 100% 0;
  }

  to {
    background-position: 0 0;
  }
}
</style>
