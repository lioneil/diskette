<script setup>
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

const { sortItems, sortLabel, pickSort } = useBoardSort();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <DropMenu :items="sortItems" role="menuitemradio" :keep-open="false" name="Sort by" @pick="pickSort" @step="pickSort">
    <template #trigger="{ open, toggle, keys }">
      <Button
        size="small"
        class="sort-control-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="toggle"
        @keydown="keys"
      >
        <IconArrowUpDown size="default" class="sort-control-icon" />
        <template v-if="!isPhone">{{ sortLabel }}</template>
        <VisuallyHidden v-else>{{ sortLabel }}</VisuallyHidden>
        <IconChevronDown size="small" />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
.sort-control-button {
  flex-shrink: 0;
}
.sort-control-button[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
.sort-control-icon {
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .sort-control-button {
    min-height: 36px;
  }
}
</style>
