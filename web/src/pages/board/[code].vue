<script setup>
import KanbanBoard from '@/components/board/KanbanBoard.vue';
import { useFilterUrl } from '@/composables/useFilterUrl.js';
import { useOpenTicket } from '@/composables/useOpenTicket.js';

useFilterUrl();
useOpenTicket();
</script>

<template>
  <KanbanBoard />
</template>
