<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import Divider from '@/components/display/Divider.vue';
import FilterPopover from '@/components/board/FilterPopover.vue';
import EpicFilter from '@/components/epics/EpicFilter.vue';
import FilterSortMenu from '@/components/board/FilterSortMenu.vue';
import SortControl from '@/components/controls/SortControl.vue';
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
    :aria-label="isPhone ? undefined : 'Filter and sort'"
    :role="isPhone ? undefined : 'toolbar'"
    align="center"
    class="planning-toolbar"
    gap="x-small"
    justify="end"
  >
    <FilterSortMenu v-if="isPhone" :count="count" :disabled="disabled" :items="items" @pick="pick" />
    <template v-else>
      <Flex align="center" class="planning-toolbar-filters" gap="none">
        <FilterPopover
          v-for="m in menus"
          :key="m.key"
          v-model="filters[m.key]"
          :disabled="disabled"
          :no-data-text="m.noDataText"
          :options="m.options"
          :search-aria-label="m.searchAriaLabel"
          :searchable="m.searchable"
          :select-all="m.selectAll"
          :text="m.label"
        />
        <EpicFilter v-model="filters.epic" :disabled="disabled" />
      </Flex>
      <Button v-if="anyMenuFilter" :disabled="disabled" class="planning-toolbar-clear" size="small" @click="clear">
        <IconX size="default" /> Clear
      </Button>
      <Divider aria-hidden="true" class="planning-toolbar-divider" strong vertical />
      <SortControl
        :direction="sort.direction"
        :disabled="disabled"
        :items="sortItems"
        :text="sortLabel"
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
