<script setup>
// The square that marks a priority, drawn by Gesso's prio class. level is a lowercase priority.
defineProps({
  level: { type: String, required: true },
});
</script>

<template>
  <span :class="['prio', level, 'dk-priority-mark']" aria-hidden="true"></span>
</template>

<style scoped>
/* The square stands alone, so it drops the gap that separates it from a label */
.dk-priority-mark {
  gap: 0;
}
</style>
