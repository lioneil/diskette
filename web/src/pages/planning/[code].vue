<script setup>
import PlanningMainWindow from '@/components/planning/PlanningMainWindow.vue';
import { useOpenTicket } from '@/composables/useOpenTicket.js';

useOpenTicket();
</script>

<template>
  <PlanningMainWindow />
</template>
