<script setup>
import KanbanBoard from '@/components/board/KanbanBoard.vue';
import { useOpenTicket } from '@/composables/useOpenTicket.js';

useOpenTicket();
</script>

<template>
  <KanbanBoard />
</template>
