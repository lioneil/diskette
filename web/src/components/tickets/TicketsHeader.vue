<script setup>
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import TicketsNewTicketButton from '@/components/tickets/TicketsNewTicketButton.vue';
import TicketsToolbar from '@/components/tickets/TicketsToolbar.vue';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page's header: its title, a magnifier that opens the filter field over the header, and the toolbar of
 * filter menus, ending with a New ticket button that opens the modal in the first shown lane. The search button shows
 * only while the page is ready; the New ticket button shows while it is ready and the board can write, and is an icon
 * button at 760 px and narrower.
 */

const { state } = useTickets();
const { text } = useTicketsView();
</script>

<template>
  <PageHeader sticky wrap>
    <SearchHeader
      v-model="text"
      :hide-button="state !== 'ready'"
      aria-label="Filter by code or title"
      data-tickets-search
      shortcut="/"
      wrap
    >
      <PageHeaderTitle>Tickets</PageHeaderTitle>
      <template #append>
        <TicketsToolbar />
        <TicketsNewTicketButton />
      </template>
    </SearchHeader>
  </PageHeader>
</template>
