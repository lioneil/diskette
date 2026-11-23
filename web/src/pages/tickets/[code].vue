<script setup>
import PageHeader from '@/components/shells/PageHeader.vue';
import { useRecentRecorder } from '@/composables/useRecentRecorder.js';

useRecentRecorder();
</script>

<template>
  <PageHeader title="Tickets" />
</template>
