<script setup>
import IllustrationPlug from '@/components/illustrations/IllustrationPlug.vue';

// What the ticket panel shows in place of the ticket while the live connection is down.
defineProps({ code: { type: String, required: true } });
</script>

<template>
  <div class="dk-offline" role="status">
    <IllustrationPlug class="dk-offline-icon" />
    <p class="dk-offline-title">Can't open {{ code }}</p>
    <p class="dk-offline-text">The Diskette server is offline. This ticket opens again once it's back.</p>
  </div>
</template>

<style scoped>
.dk-offline {
  flex: 1;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
}
.dk-offline-icon {
  width: 72px;
  height: 72px;
  margin: 0 0 8px;
  color: var(--text-dim);
}
.dk-offline-icon :deep(.ink) {
  fill: currentColor;
}
.dk-offline-icon :deep(.tint) {
  fill: color-mix(in srgb, var(--accent) 60%, transparent);
}
.dk-offline-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 20px;
  line-height: 1.25;
  color: var(--heading);
}
.dk-offline-text {
  margin: 0;
  max-width: 32ch;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
</style>
