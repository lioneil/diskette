<script setup>
import IconLock from '@/components/icons/IconLock.vue';
import { useMeta } from '@/composables/useMeta.js';

const { meta, canWrite } = useMeta();
</script>

<template>
  <span
    v-if="meta && !canWrite"
    class="badge warning dk-readonly"
    role="img"
    aria-label="Read-only: only the machine serving this board can change tickets"
    title="Only the machine serving this board can change tickets"
  >
    <IconLock /> <span class="txt-lbl">Read-only</span>
  </span>
</template>

<style scoped>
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
