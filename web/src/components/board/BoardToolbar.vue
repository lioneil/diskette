<script setup>
import IconX from '@/components/icons/IconX.vue';
import Button from '@/components/controls/Button.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Divider from '@/components/display/Divider.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import SprintChip from '@/components/shells/SprintChip.vue';
import FilterPopover from './FilterPopover.vue';
import EpicFilter from '@/components/epics/EpicFilter.vue';
import SortControl from '@/components/controls/SortControl.vue';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardFilters } from '@/composables/useBoardFilters.js';
import { useBoardSprint } from '@/composables/useBoardSprint.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useBoardFilterAnnouncement } from '@/composables/useBoardFilterAnnouncement.js';

const { text, filters } = useBoardView();
const { sortItems, sortLabel, pickSort } = useBoardSort();
const { menus, anyMenuFilter, count, clear } = useBoardFilters();
const { sprint } = useBoardSprint();
useBoardFilterAnnouncement();
</script>

<template>
  <PageHeader wrap>
    <SearchHeader v-model="text" aria-label="Filter by code or title" data-board-search shortcut="/" wrap>
      <PageHeaderTitle>Board</PageHeaderTitle>
      <Flex v-if="sprint" class="board-toolbar-sprint" gap="none">
        <SprintChip show-code />
      </Flex>
      <Block aria-live="polite" class="board-toolbar-count" tag="span">{{ count }}</Block>
      <template #append>
        <Flex
          align="center"
          aria-label="Filter and sort"
          class="board-toolbar-tools"
          gap="small"
          justify="end"
          role="toolbar"
        >
          <Flex align="center" class="board-toolbar-filterbar" gap="x-small" justify="end">
            <Flex align="center" class="board-toolbar-filters" gap="x-small">
              <FilterPopover
                v-for="m in menus"
                :key="m.key"
                v-model="filters[m.key]"
                :no-data-text="m.noDataText"
                :options="m.options"
                :search-aria-label="m.searchAriaLabel"
                :searchable="m.searchable"
                :select-all="m.selectAll"
                :text="m.label"
              />
              <EpicFilter v-model="filters.epic" />
            </Flex>
            <Button v-if="anyMenuFilter" class="board-toolbar-clear" size="small" @click="clear">
              <IconX size="default" /> Clear
            </Button>
            <Divider aria-hidden="true" class="board-toolbar-divider" strong vertical />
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
/* The chip stands apart from the title where the row has room. */
.board-toolbar-sprint {
  margin-left: var(--space-2);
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
  .board-toolbar-sprint {
    margin-left: 0;
  }
  .board-toolbar-clear {
    min-height: 36px;
  }
}
</style>
