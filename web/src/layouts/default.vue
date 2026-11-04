<script setup>
import AppBar from '@/components/shells/AppBar.vue';
import CommandPaletteTrigger from '@/components/command/CommandPaletteTrigger.vue';
import OfflineBanner from '@/components/shells/OfflineBanner.vue';
import Scrim from '@/components/containers/Scrim.vue';
import SettingsTrigger from '@/components/settings/SettingsTrigger.vue';
import ShortcutsTrigger from '@/components/shortcuts/ShortcutsTrigger.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const { isOpen: ticketOpen } = useTicketRoute();
const { isAnyOpen } = useOverlay();
const { shown, isPhone, closeSheet } = useSidebar();
const { isConnected, retry } = useLiveUpdates();
</script>

<template>
  <div class="dk-app" :inert="isAnyOpen">
    <AppBar>
      <template #search><CommandPaletteTrigger /></template>
      <template #actions>
        <ShortcutsTrigger />
        <SettingsTrigger />
      </template>
    </AppBar>
    <FadeTransition>
      <OfflineBanner v-if="!isConnected" @retry="retry()" />
    </FadeTransition>
    <div class="dk-body">
      <FadeTransition>
        <Sidebar v-if="shown" :inert="ticketOpen" />
      </FadeTransition>
      <main id="main" class="dk-main" :inert="ticketOpen || (isPhone && shown)">
        <slot />
      </main>
      <FadeTransition>
        <Scrim v-if="isPhone && shown" @close="closeSheet()" />
      </FadeTransition>
      <div id="dk-overlays"></div>
    </div>
  </div>
</template>

<style scoped>
/* A column of bar, optional banner and body; the body takes whatever height is left */
.dk-app {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-width: 0;
}

/* ---------- Body: sidebar, main, drawer ---------- */
.dk-body {
  position: relative;
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}
.dk-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  container: dk-main / inline-size;
}
</style>
