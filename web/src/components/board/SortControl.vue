<script setup>
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import { useBoardSort } from '@/composables/useBoardSort.js';

const { sortItems, sortLabel, pickSort } = useBoardSort();
</script>

<template>
  <DropMenu :items="sortItems" role="menuitemradio" :keep-open="false" name="Sort by" @pick="pickSort" @step="pickSort">
    <template #trigger="{ open, toggle, keys }">
      <Button size="small" class="dk-sort" aria-haspopup="menu" :aria-expanded="open" @click="toggle" @keydown="keys">
        <IconArrowUpDown class="sort-control-icon" />
        <span class="dk-sort-lbl">{{ sortLabel }}</span>
        <IconChevronDown class="sort-control-chevron" />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
.dk-sort[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
.dk-sort {
  flex-shrink: 0;
}
.sort-control-icon {
  font-size: 16px;
  color: var(--text-dim);
}
.sort-control-chevron {
  font-size: 14px;
}

@media (max-width: 760px) {
  .dk-sort {
    min-height: 36px;
  }
  .dk-sort-lbl {
    display: none;
  }
}
</style>
