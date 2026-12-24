<script setup>
import Button from '@/components/controls/Button.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';
import { useTickets } from '@/composables/useTickets.js';

/**
 * The "New ticket" button of the Tickets page's header. It opens the new ticket modal in the first shown lane, and shows
 * while the page is ready and the board can write. It is an icon button at 760 px and narrower.
 */

const { state } = useTickets();
const { canWrite } = useMeta();
const { open } = useNewTicketModal();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Button
    v-if="canWrite && state === 'ready'"
    :icon="isPhone"
    :size="isPhone ? 'default' : 'small'"
    aria-keyshortcuts="C"
    aria-label="New ticket"
    color="primary"
    title="New ticket (c)"
    variant="solid"
    @click="open('')"
  >
    <IconPlus size="default" />
    <template v-if="!isPhone">New ticket</template>
  </Button>
</template>
