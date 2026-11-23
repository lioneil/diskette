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
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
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
useTicketsAnnouncement();
useTicketsDrawerFocus(table);
</script>

<template>
  <Block class="tickets-main-window">
    <TicketsHeader :state="state" />
    <Block class="tickets-main-window-column">
      <EmptyState v-if="state === 'error'" text="Cannot load the tickets." role="alert">
        <template #art>
          <IllustrationServerError class="tickets-main-window-art tickets-main-window-art-error" />
        </template>
        <template #actions>
          <Button variant="solid" :disabled="isWorking" :aria-busy="isWorking" @click="retry">Retry</Button>
        </template>
      </EmptyState>

      <EmptyState v-else-if="state === 'empty'" :text="canWrite ? 'No tickets yet.' : undefined">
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

      <template v-else>
        <Banner
          v-if="archived && archiveError"
          color="error"
          title="Cannot load the archived tickets."
          class="tickets-main-window-banner"
        >
          <template #actions>
            <Button color="error" size="x-small" @click="retryArchive">Retry</Button>
          </template>
        </Banner>
        <TicketsTable ref="table" :state="state" />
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
  /* The header's measured height, one line from 1100 px; the rules below set the others */
  --tickets-main-window-header: 55px;
  --data-table-sticky-top: var(--tickets-main-window-header);
  scroll-padding-top: var(--tickets-main-window-header);
}

.tickets-main-window-column {
  max-width: 1268px;
  margin: 0 auto;
  padding: 16px 22px 40px;
  box-sizing: border-box;
}

.tickets-main-window-banner {
  margin-bottom: 12px;
}

/* The empty and error states hold an illustration over a plain paragraph. Its two tones follow the text and the accent,
   and the error state draws the accent in the danger color. */
.tickets-main-window-art {
  width: 96px;
  height: 96px;
  margin-bottom: 4px;
  --illustration-tint: var(--accent);
}

.tickets-main-window-art-error {
  --illustration-tint: var(--error);
}

.tickets-main-window-command {
  display: block;
  width: fit-content;
  margin: 8px auto 0;
  padding: 6px 10px;
  font-family: var(--font-mono);
  font-size: 0.92em;
}

@media (max-width: 760px) {
  .tickets-main-window-column {
    padding: 16px 16px 32px;
  }
}
</style>
