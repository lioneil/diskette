<script setup>
import Flex from '@/components/containers/Flex.vue';
import IllustrationPlug from '@/components/illustrations/IllustrationPlug.vue';

// What the ticket panel shows in place of the ticket while the live connection is down.
</script>

<template>
  <Flex direction="column" align="center" justify="center" gap="small" role="status" class="ticket-offline">
    <IllustrationPlug class="ticket-offline-art" />
    <p class="ticket-offline-title">Cannot open ticket</p>
    <p class="ticket-offline-text">The Diskette server is offline. This ticket opens again once it's back.</p>
  </Flex>
</template>

<style scoped>
.ticket-offline {
  flex: 1;
  min-height: 0;
  padding: 16px 22px 28px;
  text-align: center;
}

@media (max-width: 760px) {
  .ticket-offline {
    padding: 14px 18px calc(24px + env(safe-area-inset-bottom));
  }
}
.ticket-offline-art {
  width: 72px;
  height: 72px;
  margin: 0 0 8px;
  color: var(--text-dim);
  --illustration-tint: color-mix(in srgb, var(--accent) 60%, transparent);
}
.ticket-offline-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 20px;
  line-height: 1.25;
  font-style: italic;
  font-weight: 700;
  color: var(--heading);
}
.ticket-offline-text {
  margin: 0;
  max-width: 32ch;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
</style>
