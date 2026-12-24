<script setup>
import WikiMainWindow from '@/components/wiki/WikiMainWindow.vue';
import { useRecentRecorder } from '@/composables/useRecentRecorder.js';

useRecentRecorder();
</script>

<template>
  <WikiMainWindow />
</template>
