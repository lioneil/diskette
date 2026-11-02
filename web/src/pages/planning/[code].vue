<script setup>
import PlanningView from '@/components/planning/PlanningView.vue';
import { useOpenTicket } from '@/composables/useOpenTicket.js';

useOpenTicket();
</script>

<template>
  <PlanningView />
</template>
