<script setup>
import { useTemplateRef } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Banner from '@/components/feedback/Banner.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue';
import IllustrationTickets from '@/components/illustrations/IllustrationTickets.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import TicketsHeader from '@/components/tickets/TicketsHeader.vue';
import TicketsTable from '@/components/tickets/TicketsTable.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
import { useRetryButton } from '@/composables/useRetryButton.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useTickets } from '@/composables/useTickets.js';
import { useTicketsAnnouncement } from '@/composables/useTicketsAnnouncement.js';
import { useTicketsDrawerFocus } from '@/composables/useTicketsDrawerFocus.js';
import { useTicketsPage } from '@/composables/useTicketsPage.js';
import { useTicketsView } from '@/composables/useTicketsView.js';

/**
 * The Tickets page: every ticket of the project in a sortable table under a header with the count, the search and the
 * filter menus, with the loading, error and empty states. The ticket drawer opens over the page, and closing it
 * returns focus to the ticket's row.
 */

const { state, reload } = useTickets();
const { archived, archiveError, retryArchive } = useTicketsView();
const { isWorking, retry } = useRetryButton(reload);
const { canWrite } = useMeta();
const { open } = useNewTicketModal();
const { code, close } = useTicketRoute();
const table = useTemplateRef('table');
useTicketsPage();
useTicketsAnnouncement();
useTicketsDrawerFocus(table);
</script>

<template>
  <Block class="tickets-main-window">
    <TicketsHeader />
    <Block class="tickets-main-window-column">
      <Sheet v-if="state === 'error'" border rounded="default">
        <EmptyState title="Cannot load the tickets." role="alert">
          <template #actions>
            <Button variant="solid" :disabled="isWorking" :aria-busy="isWorking" @click="retry">Retry</Button>
          </template>
        </EmptyState>
      </Sheet>

      <Sheet v-else-if="state === 'empty'" border rounded="default">
        <EmptyState :title="canWrite ? 'No tickets yet.' : undefined">
          <template #art>
            <IllustrationTickets class="tickets-main-window-art" />
          </template>
          <template v-if="canWrite" #actions>
            <Button color="primary" variant="solid" @click="open('')">
              <IconPlus size="default" />
              New ticket
            </Button>
          </template>
          <template v-else #default>
            No tickets yet. Create one with
            <Sheet tag="code" bg-color="surface-2" border rounded="x-small" class="tickets-main-window-command">
              diskette new
            </Sheet>
          </template>
        </EmptyState>
      </Sheet>

      <template v-else>
        <Block v-if="archived && archiveError" class="tickets-main-window-banner">
          <Banner color="error" title="Cannot load the archived tickets.">
            <template #icon><IconTriangleAlert size="default" /></template>
            <template #actions>
              <Button color="error" variant="soft" size="x-small" @click="retryArchive">Retry</Button>
            </template>
          </Banner>
        </Block>
        <TicketsTable ref="table" />
      </template>
    </Block>
  </Block>

  <Teleport to="#overlays" defer>
    <Scrim v-if="code" clear @close="close" />
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.tickets-main-window {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  /* The header's measured height, one line from 1060 px; the rules below set the others */
  --tickets-main-window-header: 55px;
  --data-table-sticky-top: var(--tickets-main-window-header);
  scroll-padding-top: var(--tickets-main-window-header);
}

.tickets-main-window-column {
  max-width: 1268px;
  margin: 0 auto;
  padding: var(--space-4) 22px var(--space-10);
  box-sizing: border-box;
}

.tickets-main-window-banner {
  margin-bottom: var(--space-3);
  overflow: hidden;
  border-radius: var(--radius-sm);
}

/* The empty state holds an illustration over its title. Its two tones are the strong border color and the accent. */
.tickets-main-window-art {
  width: 80px;
  height: 80px;
  margin-bottom: var(--space-1);
  color: var(--border-strong);
  stroke-width: 0.5;
  --illustration-tint: var(--accent);
}

.tickets-main-window-command {
  display: block;
  width: fit-content;
  margin: var(--space-2) auto 0;
  padding: var(--space-1-5) 10px;
  font-family: var(--font-mono);
  font-size: 0.92em;
}

/* The header is one line from 1060 px, two lines under it. Open, the search field is one line. */
@container main (width < 1060px) {
  .tickets-main-window {
    --tickets-main-window-header: 95px;
  }

  .tickets-main-window:has([data-tickets-search][data-open]:not([data-closing])) {
    --tickets-main-window-header: 55px;
  }
}

/* At 760 px and narrower the header is one line with the Filter and sort button */
@media (max-width: 760px) {
  .tickets-main-window {
    --tickets-main-window-header: 57px;
  }

  .tickets-main-window:has([data-tickets-search][data-open]:not([data-closing])) {
    --tickets-main-window-header: 57px;
  }

  .tickets-main-window-column {
    padding: var(--space-4) var(--space-4) var(--space-8);
  }
}

/* The icon buttons are taller at 640 px and narrower */
@media (max-width: 640px) {
  .tickets-main-window {
    --tickets-main-window-header: 61px;
  }

  .tickets-main-window:has([data-tickets-search][data-open]:not([data-closing])) {
    --tickets-main-window-header: 61px;
  }
}
</style>
