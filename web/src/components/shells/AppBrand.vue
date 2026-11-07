<script setup>
import Flex from '@/components/containers/Flex.vue';
import Badge from '@/components/feedback/Badge.vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The project's name and ticket key as a link to the board. It renders nothing until the project's details have loaded, and it is hidden at
 * phone width.
 */

const { meta } = useMeta();
</script>

<template>
  <router-link v-if="meta" class="app-brand" to="/board" :aria-label="`${meta.name} board, key ${meta.key}`">
    <Flex tag="span" inline align="center" gap="small">
      <strong class="app-brand-name">{{ meta.name }}</strong>
      <Badge title="Ticket key">{{ meta.key }}</Badge>
    </Flex>
  </router-link>
</template>

<style scoped>
.app-brand {
  margin-left: 6px;
  color: var(--heading);
  text-decoration: none;
  min-width: 0;
}

.app-brand-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  letter-spacing: -0.01em;
}

@media (max-width: 760px) {
  .app-brand {
    display: none;
  }
}
</style>
