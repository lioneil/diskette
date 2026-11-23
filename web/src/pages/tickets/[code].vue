<script setup>
import TicketsMainWindow from '@/components/tickets/TicketsMainWindow.vue';
import { useRecentRecorder } from '@/composables/useRecentRecorder.js';

useRecentRecorder();
</script>

<template>
  <TicketsMainWindow />
</template>
