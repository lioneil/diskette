<script setup>
import PlanningMainWindow from '@/components/planning/PlanningMainWindow.vue';
import { useRecentRecorder } from '@/composables/useRecentRecorder.js';

useRecentRecorder();
</script>

<template>
  <PlanningMainWindow />
</template>
