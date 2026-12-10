<script setup>
import IconX from '@/components/icons/IconX.vue';
import Button from '@/components/controls/Button.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Divider from '@/components/display/Divider.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import FilterPopover from './FilterPopover.vue';
import EpicFilter from '@/components/epics/EpicFilter.vue';
import SortControl from './SortControl.vue';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardFilters } from '@/composables/useBoardFilters.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useBoardFilterAnnouncement } from '@/composables/useBoardFilterAnnouncement.js';

const { text, filters } = useBoardView();
const { sortItems, sortLabel, pickSort } = useBoardSort();
const { menus, anyMenuFilter, count, clear } = useBoardFilters();
useBoardFilterAnnouncement();
</script>

<template>
  <PageHeader wrap>
    <SearchHeader v-model="text" aria-label="Filter by code or title" shortcut="/" wrap data-board-search>
      <PageHeaderTitle>Board</PageHeaderTitle>
      <Block tag="span" class="board-toolbar-count" aria-live="polite">{{ count }}</Block>
      <template #append>
        <Flex
          align="center"
          justify="end"
          gap="small"
          class="board-toolbar-tools"
          role="toolbar"
          aria-label="Filter and sort"
        >
          <Flex align="center" justify="end" gap="x-small" class="board-toolbar-filterbar">
            <Flex align="center" gap="x-small" class="board-toolbar-filters">
              <FilterPopover
                v-for="m in menus"
                :key="m.key"
                v-model="filters[m.key]"
                :text="m.label"
                :options="m.options"
                :no-data-text="m.noDataText"
                :searchable="m.searchable"
                :search-aria-label="m.searchAriaLabel"
              />
              <EpicFilter v-model="filters.epic" />
            </Flex>
            <Button v-if="anyMenuFilter" size="small" class="board-toolbar-clear" @click="clear">
              <IconX size="default" /> Clear
            </Button>
            <Divider vertical strong aria-hidden="true" class="board-toolbar-divider" />
            <SortControl :items="sortItems" :text="sortLabel" @pick="pickSort" @step="pickSort" />
          </Flex>
        </Flex>
      </template>
    </SearchHeader>
  </PageHeader>
</template>

<style scoped>
.board-toolbar-count {
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
/* The tools take the room they need and shrink when the row is short; the search header's spacer takes the free
   space, so the search button is just before the menus. */
.board-toolbar-tools {
  min-width: 0;
  margin-left: 6px;
}
.board-toolbar-filterbar {
  min-width: 0;
}
/* The doubled class outranks the divider's own margin */
.board-toolbar-divider.board-toolbar-divider {
  margin: 7px 4px;
}
/* The menus scroll sideways when the row is short of room; Clear and the sort keep their own space beside them.
   The scroller clips on every side, so room for a focus ring, taken back by the margin, keeps the rings whole. */
.board-toolbar-filters {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: calc(var(--focus-width) + var(--focus-offset));
  margin: calc(-1 * (var(--focus-width) + var(--focus-offset)));
}
.board-toolbar-clear {
  flex-shrink: 0;
}

/* When the main area is narrow: title and search button, then the menus */
@container main (max-width: 940px) {
  .board-toolbar-tools {
    display: contents;
  }
  .board-toolbar-filterbar {
    flex: 1 1 100%;
  }
}

@media (max-width: 760px) {
  .board-toolbar-clear {
    min-height: 36px;
  }
}
</style>
