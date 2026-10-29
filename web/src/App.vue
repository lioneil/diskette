<script setup>
import DefaultLayout from '@/layouts/default.vue';
import CommandPalette from '@/components/command/CommandPalette.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import ShortcutsModal from '@/components/shortcuts/ShortcutsModal.vue';
import Toaster from '@/components/controls/Toaster.vue';
import { useBootstrap } from '@/composables/useBootstrap.js';

useBootstrap();
</script>

<template>
  <DefaultLayout>
    <router-view />
  </DefaultLayout>
  <CommandPalette />
  <SettingsModal />
  <ShortcutsModal />
  <Toaster />
</template>
