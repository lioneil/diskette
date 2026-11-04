<script setup>
import Button from '@/components/controls/Button.vue';
import IconSettings from '@/components/icons/IconSettings.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { open } = useSettingsModal();
</script>

<template>
  <Button icon size="x-small" aria-label="Settings" title="Settings" @click="open()">
    <IconSettings />
  </Button>
</template>
