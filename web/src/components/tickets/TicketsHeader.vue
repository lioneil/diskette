<script setup>
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import TicketsToolbar from '@/components/tickets/TicketsToolbar.vue';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's header: its title, a magnifier that opens the filter field over the header, and the toolbar of
 * filter menus. The search button shows only while the page is ready.
 */

const { state } = useTickets();
const { text } = useTicketsView();
</script>

<template>
  <PageHeader sticky wrap>
    <SearchHeader
      v-model="text"
      data-tickets-search
      aria-label="Filter by code or title"
      shortcut="/"
      wrap
      :hide-button="state !== 'ready'"
    >
      <PageHeaderTitle>Tickets</PageHeaderTitle>
      <template #append>
        <TicketsToolbar />
      </template>
    </SearchHeader>
  </PageHeader>
</template>
