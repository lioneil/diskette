<script setup>
// Stands in for the Settings dialog while its code loads: it draws nothing, and Escape closes Settings.
import { useEscapeClose } from '@/composables/useEscapeClose.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { close } = useSettingsModal();
useEscapeClose(close);
</script>

<template>
  <slot />
</template>
