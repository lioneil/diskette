<script setup>
const emit = defineEmits(['close']);
</script>

<template>
  <div class="dk-scrim" aria-hidden="true" @click="emit('close')"></div>
</template>
