<script setup>
import IconInfo from '@/components/icons/IconInfo.vue';
</script>

<template>
  <p class="info-note dk-cli-hint">
    <IconInfo /><span><slot /></span>
  </p>
</template>

<style scoped>
.dk-cli-hint {
  margin: 14px 0 0;
}
.dk-cli-hint :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.95em;
  color: var(--text);
}
</style>
