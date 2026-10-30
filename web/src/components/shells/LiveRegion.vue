<script setup>
import { useAnnounce } from '@/composables/useAnnounce.js';

const { message } = useAnnounce();
</script>

<template>
  <p class="sr-only" aria-live="polite">{{ message }}</p>
</template>
