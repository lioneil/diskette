<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import Divider from '@/components/display/Divider.vue';
import FilterPopover from '@/components/board/FilterPopover.vue';
import EpicFilter from '@/components/epics/EpicFilter.vue';
import FilterSortMenu from '@/components/board/FilterSortMenu.vue';
import SortControl from '@/components/board/SortControl.vue';
import IconX from '@/components/icons/IconX.vue';
import { useFilterSortMenu } from '@/composables/useFilterSortMenu.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * The Planning header's filter menus, Clear and sort, between the search field and Plan a sprint. On a phone they
 * become the one Filter and sort button. One element holds either, so the page's layout rules reach it on every width.
 * `disabled` disables the menus and the sort, as while the page has nothing to filter.
 */

defineProps({
  ...makeDisabledProps(),
});

const { filters, sort, menus, anyMenuFilter, clear, sortItems, sortLabel, pickSort } = usePlanningView();
const { items, pick, count } = useFilterSortMenu(usePlanningView());
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Flex
    align="center"
    justify="end"
    gap="x-small"
    class="planning-toolbar"
    :role="isPhone ? undefined : 'toolbar'"
    :aria-label="isPhone ? undefined : 'Filter and sort'"
  >
    <FilterSortMenu v-if="isPhone" :items="items" :count="count" :disabled="disabled" @pick="pick" />
    <template v-else>
      <Flex align="center" gap="x-small" class="planning-toolbar-filters">
        <FilterPopover
          v-for="m in menus"
          :key="m.key"
          v-model="filters[m.key]"
          :text="m.label"
          :options="m.options"
          :no-data-text="m.noDataText"
          :searchable="m.searchable"
          :search-aria-label="m.searchAriaLabel"
          :disabled="disabled"
        />
        <EpicFilter v-model="filters.epic" :disabled="disabled" />
      </Flex>
      <Button v-if="anyMenuFilter" size="small" class="planning-toolbar-clear" :disabled="disabled" @click="clear">
        <IconX size="default" /> Clear
      </Button>
      <Divider vertical strong aria-hidden="true" class="planning-toolbar-divider" />
      <SortControl
        :items="sortItems"
        :text="sortLabel"
        :direction="sort.direction"
        :disabled="disabled"
        @pick="pickSort"
        @step="pickSort"
      />
    </template>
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
