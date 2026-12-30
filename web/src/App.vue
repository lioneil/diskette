<script setup>
import DefaultLayout from '@/layouts/default.vue';
import NewTicketModal from '@/components/board/NewTicketModal.vue';
import CommandPalette from '@/components/command/CommandPalette.vue';
import ShortcutsModal from '@/components/shortcuts/ShortcutsModal.vue';
import AboutModal from '@/components/about/AboutModal.vue';
import AddDocumentModal from '@/components/ticket/AddDocumentModal.vue';
import SprintDialog from '@/components/planning/SprintDialog.vue';
import ConfirmDialog from '@/components/feedback/ConfirmDialog.vue';
import LiveRegion from '@/components/shells/LiveRegion.vue';
import Toaster from '@/components/feedback/Toaster.vue';
import { useBootstrap } from '@/composables/useBootstrap.js';
import { useSettingsModalLoad } from '@/composables/useSettingsModalLoad.js';
import { useWikiNewPageLoad } from '@/composables/useWikiNewPageLoad.js';

useBootstrap();
const { SettingsModal, isWanted: isSettingsWanted } = useSettingsModalLoad();
const { WikiNewPageModal, isWanted: isNewPageWanted } = useWikiNewPageLoad();
</script>

<template>
  <DefaultLayout>
    <router-view />
  </DefaultLayout>
  <CommandPalette />
  <SettingsModal v-if="isSettingsWanted" />
  <NewTicketModal />
  <AddDocumentModal />
  <SprintDialog />
  <WikiNewPageModal v-if="isNewPageWanted" />
  <ShortcutsModal />
  <AboutModal />
  <Toaster />
  <ConfirmDialog />
  <LiveRegion />
</template>
