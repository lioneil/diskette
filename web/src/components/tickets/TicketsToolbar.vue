<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import Switch from '@/components/controls/Switch.vue';
import Divider from '@/components/display/Divider.vue';
import FilterPopover from '@/components/board/FilterPopover.vue';
import EpicFilter from '@/components/epics/EpicFilter.vue';
import FilterSortMenu from '@/components/board/FilterSortMenu.vue';
import IconX from '@/components/icons/IconX.vue';
import { useFilterSortMenu } from '@/composables/useFilterSortMenu.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets header's filter menus, Clear and the Show archived switch, after the search field. On a phone they
 * become the one Filter and sort button. One element holds either, so the page's layout rules reach it on every width.
 * The menus and Clear are disabled while no ticket is listed or the load failed; the switch stays enabled, since it
 * can list tickets the board hides.
 */

const { canFilter } = useTickets();
const { filters, archived, menus, anyMenuFilter, clear } = useTicketsView();
const { items, pick, count } = useFilterSortMenu(useTicketsView());
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Flex
    align="center"
    gap="x-small"
    class="tickets-toolbar"
    :role="isPhone ? undefined : 'toolbar'"
    :aria-label="isPhone ? undefined : 'Filter and sort'"
  >
    <FilterSortMenu v-if="isPhone" :items="items" :count="count" :disabled="!canFilter" @pick="pick" />
    <template v-else>
      <Flex align="center" gap="x-small" class="tickets-toolbar-filters">
        <FilterPopover
          v-for="m in menus"
          :key="m.key"
          v-model="filters[m.key]"
          :text="m.label"
          :options="m.options"
          :no-data-text="m.noDataText"
          :searchable="m.searchable"
          :search-aria-label="m.searchAriaLabel"
          :disabled="!canFilter"
        />
        <EpicFilter v-model="filters.epic" :disabled="!canFilter" />
      </Flex>
      <Button v-if="anyMenuFilter" size="small" class="tickets-toolbar-clear" :disabled="!canFilter" @click="clear">
        <IconX size="default" /> Clear
      </Button>
      <Divider vertical strong aria-hidden="true" class="tickets-toolbar-divider" />
      <Switch v-model="archived" label="Show archived" hide-details class="tickets-toolbar-archived" />
    </template>
  </Flex>
</template>

<style scoped>
/* The tools take the room they need and shrink when the row is short; the search header's spacer takes the free space,
   so the magnifier is just before the menus. */
.tickets-toolbar {
  flex: 0 1 auto;
  min-width: 0;
}

/* The doubled class outranks the divider's own margin; 7px has no spacing token */
.tickets-toolbar-divider.tickets-toolbar-divider {
  margin: 7px var(--space-1);
}

/* The menus scroll sideways when the row is short of room; Clear and the switch keep their own space beside them.
   The scroller clips on every side, so room for a focus ring, taken back by the margin, keeps the rings whole. */
.tickets-toolbar-filters {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: calc(var(--focus-width) + var(--focus-offset));
  margin: calc(-1 * (var(--focus-width) + var(--focus-offset)));
}

.tickets-toolbar-clear,
.tickets-toolbar-archived {
  flex-shrink: 0;
}

.tickets-toolbar-archived {
  white-space: nowrap;
}

/* When the main area is narrow the tools take a second line, pushed right; the title, the count and the magnifier keep
   the first. The Filter and sort button, which has no toolbar role, stays on the first line. */
@container main (width < 1060px) {
  .tickets-toolbar[role='toolbar'] {
    order: 3;
    flex: 1 1 100%;
    justify-content: flex-end;
    margin-top: var(--space-1);
  }
}
</style>
