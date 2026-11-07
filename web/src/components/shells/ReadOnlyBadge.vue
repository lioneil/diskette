<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import IconLock from '@/components/icons/IconLock.vue';
import { useMeta } from '@/composables/useMeta.js';

/** A warning pill in the app bar, shown while the board is read-only because another machine is serving it. */
const { meta, canWrite } = useMeta();
</script>

<template>
  <Sheet
    v-if="meta && !canWrite"
    tag="span"
    color="warning"
    rounded="pill"
    class="read-only-badge"
    role="img"
    aria-label="Read-only: only the machine serving this board can change tickets"
    title="Only the machine serving this board can change tickets"
  >
    <Flex tag="span" align="center" gap="x-small">
      <IconLock size="small" />
      <Block tag="span" class="read-only-badge-label">Read-only</Block>
    </Flex>
  </Sheet>
</template>

<style scoped>
.read-only-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  height: 28px;
  margin-right: 6px;
  padding: 0 10px;
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 1;
  color: var(--warning);
  cursor: default;
}

@media (max-width: 760px) {
  .read-only-badge {
    padding: 0 8px;
    margin-right: 0;
  }
  .read-only-badge-label {
    display: none;
  }
}
</style>
