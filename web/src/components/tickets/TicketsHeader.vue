<script setup>
import Block from '@/components/containers/Block.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import TicketsToolbar from '@/components/tickets/TicketsToolbar.vue';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's header: its title with the count of tickets, a magnifier that opens the filter field over the
 * header, and the toolbar of filter menus. The search button shows only while the page is ready.
 */

const { state } = useTickets();
const { text, count } = useTicketsView();
</script>

<template>
  <PageHeader sticky wrap>
    <SearchHeader
      v-model="text"
      data-tickets-search
      label="Filter by code or title"
      shortcut="/"
      wrap
      :hide-button="state !== 'ready'"
    >
      <PageHeaderTitle>Tickets</PageHeaderTitle>
      <Block v-if="state === 'ready'" tag="span" class="tickets-header-count">{{ count }}</Block>
      <template #append>
        <TicketsToolbar />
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
</style>
