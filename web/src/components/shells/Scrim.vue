<script setup>
const emit = defineEmits(['close']);
</script>

<template>
  <div class="dk-scrim" aria-hidden="true" @click="emit('close')"></div>
</template>

<style scoped>
/* The phone's sidebar sheet sits over this */
.dk-scrim {
  position: fixed;
  inset: 0;
  z-index: calc(var(--z-sheet) - 1);
  background: var(--scrim);
  animation: fade var(--dur) var(--ease);
}
.dk-scrim.dk-leaving {
  animation: dk-fade-out var(--dur-fast) var(--ease) forwards;
}
</style>
