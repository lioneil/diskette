<script setup>
import PlanningMainWindow from '@/components/planning/PlanningMainWindow.vue';
import { usePlanningRedirect } from '@/composables/usePlanningRedirect.js';
import { useRecentRecorder } from '@/composables/useRecentRecorder.js';

usePlanningRedirect();
useRecentRecorder();
</script>

<template>
  <PlanningMainWindow />
</template>
