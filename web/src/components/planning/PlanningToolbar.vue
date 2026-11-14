<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import Divider from '@/components/display/Divider.vue';
import FilterPopover from '@/components/board/FilterPopover.vue';
import SortControl from '@/components/board/SortControl.vue';
import IconX from '@/components/icons/IconX.vue';
import PlanningFilterMenu from '@/components/planning/PlanningFilterMenu.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

/**
 * The Planning header's filter menus, Clear and sort, between the search field and Plan a sprint. On a phone they
 * become the one Filter and sort button.
 */

const { filters, sort, menus, anyMenuFilter, clear, sortItems, sortLabel, pickSort } = usePlanningView();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <PlanningFilterMenu v-if="isPhone" />
  <Flex
    v-else
    align="center"
    justify="end"
    gap="x-small"
    class="planning-toolbar"
    role="toolbar"
    aria-label="Filter and sort"
  >
    <Flex align="center" gap="x-small" class="planning-toolbar-filters">
      <FilterPopover v-for="m in menus" :key="m.key" v-model="filters[m.key]" :label="m.label" :options="m.options" />
    </Flex>
    <Button v-if="anyMenuFilter" size="small" class="planning-toolbar-clear" @click="clear">
      <IconX size="default" /> Clear
    </Button>
    <Divider vertical strong aria-hidden="true" class="planning-toolbar-divider" />
    <SortControl :items="sortItems" :label="sortLabel" :direction="sort.direction" @pick="pickSort" @step="pickSort" />
  </Flex>
</template>

<style scoped>
.planning-toolbar {
  min-width: 0;
}

/* The doubled class outranks the divider's own margin */
.planning-toolbar-divider.planning-toolbar-divider {
  margin: 7px 4px;
}

/* The menus scroll sideways when the row is short of room; Clear and the sort keep their own space beside them.
   The scroller clips on every side, so room for a focus ring, taken back by the margin, keeps the rings whole. */
.planning-toolbar-filters {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: calc(var(--focus-width) + var(--focus-offset));
  margin: calc(-1 * (var(--focus-width) + var(--focus-offset)));
}

.planning-toolbar-clear {
  flex-shrink: 0;
}
</style>
