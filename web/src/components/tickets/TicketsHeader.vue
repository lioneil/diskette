<script setup>
import Button from '@/components/controls/Button.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import TicketsToolbar from '@/components/tickets/TicketsToolbar.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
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
const { canWrite } = useMeta();
const { open } = useNewTicketModal();
const isPhone = useMediaQuery('(max-width: 760px)');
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
        <Button
          v-if="canWrite && state === 'ready'"
          color="primary"
          variant="solid"
          :size="isPhone ? 'default' : 'small'"
          :icon="isPhone"
          aria-label="New ticket"
          title="New ticket (c)"
          aria-keyshortcuts="C"
          @click="open('')"
        >
          <IconPlus size="default" />
          <template v-if="!isPhone">New ticket</template>
        </Button>
      </template>
    </SearchHeader>
  </PageHeader>
</template>
