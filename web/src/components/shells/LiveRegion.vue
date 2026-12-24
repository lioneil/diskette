<script setup>
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import { useAnnounce } from '@/composables/useAnnounce.js';

/** A polite live region, hidden from the screen, that a screen reader reads the latest announcement from. */
const { message } = useAnnounce();
</script>

<template>
  <VisuallyHidden aria-live="polite" tag="p">{{ message }}</VisuallyHidden>
</template>
