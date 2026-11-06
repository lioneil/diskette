<script setup>
// Loading lines, one per entry of widths. An empty width is the full width. title adds a taller line first.
defineProps({
  widths: { type: /** @type {import('vue').PropType<string[]>} */ (Array), default: () => ['', '92%', '70%'] },
  title: { type: Boolean, default: false },
});
</script>

<template>
  <div class="dk-skeleton-lines">
    <div v-if="title" class="skeleton dk-skeleton-title"></div>
    <div v-for="(w, i) in widths" :key="i" class="skeleton" :style="w ? { width: w } : null"></div>
  </div>
</template>

<style scoped>
.dk-skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dk-skeleton-lines .skeleton {
  height: 11px;
}
.dk-skeleton-lines .dk-skeleton-title {
  height: 24px;
  width: 70%;
}
</style>
