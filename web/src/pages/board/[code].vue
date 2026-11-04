<script setup>
import KanbanBoard from '@/components/board/KanbanBoard.vue';
import { useFilterUrl } from '@/composables/useFilterUrl.js';
import { useRecentRecorder } from '@/composables/useRecentRecorder.js';

useFilterUrl();
useRecentRecorder();
</script>

<template>
  <KanbanBoard />
</template>
