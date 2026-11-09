<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import IconRadioTower from '@/components/icons/IconRadioTower.vue';
import IconUnplug from '@/components/icons/IconUnplug.vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useLivePulse } from '@/composables/useLivePulse.js';

/**
 * A round status light in the app bar: green with a radio tower while the live connection is up, red with an unplugged cable
 * while it is down. It pulses when an update arrives.
 */
const { isConnected } = useLiveUpdates();
const { isRinging } = useLivePulse();
</script>

<template>
  <Sheet
    id="live"
    tag="span"
    :type="isConnected ? 'success' : 'error'"
    variant="soft"
    rounded="pill"
    :class="['live-status', { 'live-status-offline': !isConnected, 'live-status-pulse': isRinging }]"
    role="status"
    :aria-label="isConnected ? 'Live' : 'Offline'"
    :title="isConnected ? 'Watching the ticket files for changes' : 'The connection to diskette serve is down'"
  >
    <Flex tag="span" align="center" justify="center" class="live-status-icon">
      <IconRadioTower v-if="isConnected" size="default" />
      <IconUnplug v-else size="default" />
    </Flex>
  </Sheet>
</template>

<style scoped>
.live-status {
  display: inline-block;
  width: 28px;
  height: 28px;
  margin-right: 4px;
  color: var(--success);
  cursor: default;
}
.live-status-offline {
  color: var(--error);
}
.live-status-icon {
  width: 100%;
  height: 100%;
}
.live-status-pulse {
  animation: dk-pulse 900ms var(--ease-out) 3;
}
.live-status-pulse :deep([data-arc]) {
  animation: dk-arc 900ms var(--ease-out) 3;
}
/* The inner arcs beat on a longer cycle so they drift out of step with the ring. */
.live-status-pulse :deep([data-arc='in']) {
  animation-duration: 1350ms;
}
@keyframes dk-arc {
  0% {
    opacity: 0.15;
  }
  50%,
  100% {
    opacity: 1;
  }
}
@keyframes dk-pulse {
  0% {
    box-shadow: 0 0 0 0 var(--success);
  }
  100% {
    box-shadow: 0 0 0 6px transparent;
  }
}

@media (max-width: 760px) {
  .live-status {
    margin-right: 0;
  }
}
</style>
