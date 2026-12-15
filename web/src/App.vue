<script setup>
import DefaultLayout from '@/layouts/default.vue';
import NewTicketModal from '@/components/board/NewTicketModal.vue';
import CommandPalette from '@/components/command/CommandPalette.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import ShortcutsModal from '@/components/shortcuts/ShortcutsModal.vue';
import AboutModal from '@/components/about/AboutModal.vue';
import AddDocumentModal from '@/components/ticket/AddDocumentModal.vue';
import SprintDialog from '@/components/planning/SprintDialog.vue';
import ConfirmDialog from '@/components/feedback/ConfirmDialog.vue';
import LiveRegion from '@/components/shells/LiveRegion.vue';
import Toaster from '@/components/feedback/Toaster.vue';
import { useBootstrap } from '@/composables/useBootstrap.js';

useBootstrap();
</script>

<template>
  <DefaultLayout>
    <router-view />
  </DefaultLayout>
  <CommandPalette />
  <SettingsModal />
  <NewTicketModal />
  <AddDocumentModal />
  <SprintDialog />
  <ShortcutsModal />
  <AboutModal />
  <Toaster />
  <ConfirmDialog />
  <LiveRegion />
</template>
