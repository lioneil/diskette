<script setup>
import IconLock from '@/components/icons/IconLock.vue';
import { useMeta } from '@/composables/useMeta.js';

const { meta, canWrite } = useMeta();
</script>

<template>
  <span
    v-if="meta && !canWrite"
    class="dk-readonly read-only-badge"
    role="img"
    aria-label="Read-only: only the machine serving this board can change tickets"
    title="Only the machine serving this board can change tickets"
  >
    <IconLock /> <span class="txt-lbl">Read-only</span>
  </span>
</template>

<style scoped>
.read-only-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 18px;
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  background: var(--warning-soft);
  color: var(--warning);
}
.dk-readonly {
  margin-right: 6px;
  height: 28px;
  padding: 0 10px;
  gap: 5px;
  border-radius: var(--radius-pill);
  cursor: default;
}
.dk-readonly .i {
  width: 13px;
  height: 13px;
}

@media (max-width: 760px) {
  .dk-readonly {
    padding: 0 8px;
    margin-right: 0;
  }
  .dk-readonly .txt-lbl {
    display: none;
  }
}
</style>
