<script setup>
import IconX from '@/components/icons/IconX.vue';
import Button from '@/components/controls/Button.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import FilterPopover from './FilterPopover.vue';
import SortControl from './SortControl.vue';
import { useBoardFilters } from '@/composables/useBoardFilters.js';
import { useBoardView } from '@/composables/useBoardView.js';

const { text, filters } = useBoardView();
const { menus, anyMenuFilter, count, clear } = useBoardFilters();
</script>

<template>
  <PageHeader title="Board">
    <span class="dk-head-count" aria-live="polite">{{ count }}</span>
    <div class="dk-tools" role="toolbar" aria-label="Filter and sort">
      <SearchInput
        v-model="text"
        class="board-toolbar-filter"
        clearable
        label="Filter by code or title"
        placeholder="Filter by code or title"
      />
      <div class="dk-filterbar">
        <div class="dk-filters">
          <FilterPopover
            v-for="m in menus"
            :key="m.key"
            v-model="filters[m.key]"
            :label="m.label"
            :options="m.options"
          />
        </div>
        <Button v-if="anyMenuFilter" size="small" class="dk-clear" @click="clear">
          <IconX class="board-toolbar-clear-icon" /> Clear
        </Button>
        <span class="vsep" aria-hidden="true"></span>
        <SortControl />
      </div>
    </div>
  </PageHeader>
</template>

<style scoped>
.dk-head-count {
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.board-toolbar-clear-icon {
  font-size: 16px;
}
/* Title and count on the left; search, filter menus and sort pushed to the right */
.dk-tools {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-left: 6px;
}
.board-toolbar-filter {
  flex: 0 1 240px;
  min-width: 120px;
}
.dk-filterbar {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 2px;
}
.dk-filterbar .vsep {
  margin: 7px 6px;
}
/* The menus scroll sideways when the row is short of room; Clear and the sort keep their own space beside them.
   The scroller clips on every side, so room for a focus ring, taken back by the margin, keeps the rings whole. */
.dk-filters {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: calc(var(--focus-width) + var(--focus-offset));
  margin: calc(-1 * (var(--focus-width) + var(--focus-offset)));
}
.dk-filters :deep(.dk-fbtn),
.dk-clear {
  flex-shrink: 0;
}

/* When the main area is narrow: title and filter field, then the menus */
@container dk-main (max-width: 940px) {
  @media (min-width: 761px) {
    .dk-page-header {
      padding: 10px 18px;
    }
  }
  .dk-page-header :deep(.dk-page-header-row) {
    flex-wrap: wrap;
  }
  .dk-tools {
    display: contents;
  }
  .board-toolbar-filter {
    flex: 1 1 160px;
    width: auto;
    margin-left: 6px;
  }
  .dk-filterbar {
    flex: 1 1 100%;
    justify-content: flex-end;
  }
}

@media (max-width: 760px) {
  .dk-filters :deep(.dk-fbtn),
  .dk-clear {
    min-height: 36px;
  }
}
</style>
