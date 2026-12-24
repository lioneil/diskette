<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useTicketsView } from '@/composables/useTicketsView.js';

/** The Tickets table's body while the search and the menus leave no ticket: the message and a button that clears them. */

const { clearAll } = useTicketsView();
</script>

<template>
  <Flex align="center" direction="column" gap="small">
    <Block class="tickets-no-match-text" tag="p">No tickets match</Block>
    <Button variant="outline" @click="clearAll">Clear filters</Button>
  </Flex>
</template>

<style scoped>
.tickets-no-match-text {
  margin: 0;
  color: var(--text-dim);
}
</style>
