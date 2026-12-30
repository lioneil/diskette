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
    aria-label="Read-only: only the machine serving this board can change its tickets and wiki pages"
    class="read-only-badge"
    color="warning"
    role="img"
    rounded="pill"
    tag="span"
    title="Only the machine serving this board can change its tickets and wiki pages"
    variant="soft"
  >
    <Flex align="center" class="read-only-badge-content" gap="x-small" tag="span">
      <IconLock size="small" />
      <Block class="read-only-badge-label" tag="span">Read-only</Block>
    </Flex>
  </Sheet>
</template>

<style scoped>
.read-only-badge {
  display: inline-block;
  flex-shrink: 0;
  height: 28px;
  margin-right: 6px;
  padding: 0 10px;
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 1;
  color: var(--color-label);
  cursor: default;
}

/* The row fills the pill so its icon and label sit centered in the 28px height */
.read-only-badge-content {
  height: 100%;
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
