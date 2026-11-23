<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import Switch from '@/components/controls/Switch.vue';
import Divider from '@/components/display/Divider.vue';
import FilterPopover from '@/components/board/FilterPopover.vue';
import FilterSortMenu from '@/components/board/FilterSortMenu.vue';
import IconX from '@/components/icons/IconX.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import { useFilterSortMenu } from '@/composables/useFilterSortMenu.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's header: its title with the count of tickets, a magnifier that opens the filter field over the
 * header, the six filter menus, Clear while a menu has a choice, and the Show archived switch. At 760 px and narrower
 * the menus, Clear and the switch become the one Filter and sort button.
 */
const props = defineProps({
  /** The page's state: `loading`, `error`, `empty` or `ready`. The search button shows only when it is `ready`. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
});

const { text, filters, archived, menus, anyMenuFilter, clear, count } = useTicketsView();
const { items, pick, count: filterCount } = useFilterSortMenu(useTicketsView());
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <PageHeader sticky wrap>
    <SearchHeader
      v-model="text"
      data-tickets-search
      label="Filter by code or title"
      shortcut="/"
      wrap
      :hide-button="props.state !== 'ready'"
    >
      <PageHeaderTitle>Tickets</PageHeaderTitle>
      <Block v-if="props.state === 'ready'" tag="span" class="tickets-header-count">{{ count }}</Block>
      <template #append>
        <FilterSortMenu
          v-if="isPhone"
          :items="items"
          :count="filterCount"
          :disabled="props.state === 'empty' || props.state === 'error'"
          @pick="pick"
        />
        <Flex
          v-else
          align="center"
          gap="x-small"
          class="tickets-header-toolbar"
          role="toolbar"
          aria-label="Filter and sort"
        >
          <Flex align="center" gap="x-small" class="tickets-header-filters">
            <FilterPopover
              v-for="m in menus"
              :key="m.key"
              v-model="filters[m.key]"
              :label="m.label"
              :options="m.options"
              :no-data-text="m.noDataText"
              :disabled="props.state === 'empty' || props.state === 'error'"
            />
          </Flex>
          <Button
            v-if="anyMenuFilter"
            size="small"
            class="tickets-header-clear"
            :disabled="props.state === 'empty' || props.state === 'error'"
            @click="clear"
          >
            <IconX size="default" /> Clear
          </Button>
          <Divider vertical strong aria-hidden="true" class="tickets-header-divider" />
          <Switch
            v-model="archived"
            label="Show archived"
            hide-details
            class="tickets-header-archived"
            :disabled="props.state === 'empty' || props.state === 'error'"
          />
        </Flex>
      </template>
    </SearchHeader>
  </PageHeader>
</template>

<style scoped>
.tickets-header-count {
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* The tools take the room they need and shrink when the row is short; the search header's spacer takes the free space,
   so the magnifier is just before the menus. */
.tickets-header-toolbar {
  flex: 0 1 auto;
  min-width: 0;
}

/* The doubled class outranks the divider's own margin */
.tickets-header-divider.tickets-header-divider {
  margin: 7px 4px;
}

/* The menus scroll sideways when the row is short of room; Clear and the switch keep their own space beside them.
   The scroller clips on every side, so room for a focus ring, taken back by the margin, keeps the rings whole. */
.tickets-header-filters {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: calc(var(--focus-width) + var(--focus-offset));
  margin: calc(-1 * (var(--focus-width) + var(--focus-offset)));
}

.tickets-header-clear,
.tickets-header-archived {
  flex-shrink: 0;
}

.tickets-header-archived {
  white-space: nowrap;
}

/* When the main area is narrow the tools take a second line, pushed right; the title, the count and the magnifier keep
   the first. */
@container main (width < 1060px) {
  .tickets-header-toolbar {
    order: 3;
    flex: 1 1 100%;
    justify-content: flex-end;
    margin-top: var(--space-1);
  }
}
</style>
