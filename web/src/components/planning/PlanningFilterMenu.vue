<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import IconSlidersHorizontal from '@/components/icons/IconSlidersHorizontal.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import { usePlanningFilterMenu } from '@/composables/usePlanningFilterMenu.js';

/**
 * The phone's one button for the Planning page's filters and sort. Its menu lists each filter with its values in a
 * submenu, then the sort, and Clear filters while any filter has a choice.
 */

defineProps({
  /** Whether the button is disabled and the menu cannot open. */
  disabled: { type: Boolean, default: false },
});

const { items, pick, count } = usePlanningFilterMenu();
</script>

<template>
  <DropMenu :items="items" role="menuitem" :keep-open="false" @pick="pick">
    <template #trigger="{ open, toggle }">
      <Button
        size="small"
        class="planning-filter-menu-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        :disabled="disabled"
        @click="toggle"
      >
        <IconSlidersHorizontal size="default" />
        Filter and sort
        <Badge v-if="count" color="primary">{{ count }}</Badge>
      </Button>
    </template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
</template>

<style scoped>
.planning-filter-menu-button {
  flex-shrink: 0;
  min-height: 36px;
}
</style>
