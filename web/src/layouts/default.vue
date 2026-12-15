<script setup>
import AppBar from '@/components/shells/AppBar.vue';
import Brand from '@/components/brand/Brand.vue';
import Flex from '@/components/containers/Flex.vue';
import LiveStatus from '@/components/shells/LiveStatus.vue';
import OverlayTarget from '@/components/containers/OverlayTarget.vue';
import ReadOnlyBadge from '@/components/shells/ReadOnlyBadge.vue';
import SidebarToggle from '@/components/sidebar/SidebarToggle.vue';
import SprintChip from '@/components/shells/SprintChip.vue';
import CommandPaletteTrigger from '@/components/command/CommandPaletteTrigger.vue';
import OfflineBanner from '@/components/shells/OfflineBanner.vue';
import Scrim from '@/components/containers/Scrim.vue';
import SettingsTrigger from '@/components/settings/SettingsTrigger.vue';
import ShortcutsTrigger from '@/components/shortcuts/ShortcutsTrigger.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';
import UserMenuDropdown from '@/components/user-menu/UserMenuDropdown.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const { isOpen: ticketOpen } = useTicketRoute();
const { isAnyOpen } = useOverlay();
const { shown, isPhone, closeSheet } = useSidebar();
const { isConnected, retry } = useLiveUpdates();
const { isUsingSprints } = useSprintsSetting();
</script>

<template>
  <Flex direction="column" gap="none" class="default-layout" :inert="isAnyOpen">
    <AppBar>
      <template #prepend>
        <SidebarToggle />
        <Brand />
      </template>
      <CommandPaletteTrigger />
      <template #append>
        <ReadOnlyBadge />
        <SprintChip v-if="isUsingSprints" />
        <LiveStatus />
        <ShortcutsTrigger />
        <SettingsTrigger />
        <UserMenuDropdown />
      </template>
    </AppBar>
    <FadeTransition>
      <OfflineBanner v-if="!isConnected" @retry="retry()" />
    </FadeTransition>
    <Flex gap="none" class="default-layout-body">
      <FadeTransition>
        <Sidebar v-if="shown" :inert="ticketOpen" />
      </FadeTransition>
      <Flex
        id="main"
        tag="main"
        direction="column"
        gap="none"
        class="default-layout-main"
        :inert="ticketOpen || (isPhone && shown)"
      >
        <slot />
      </Flex>
      <FadeTransition>
        <Scrim v-if="isPhone && shown" @close="closeSheet()" />
      </FadeTransition>
      <OverlayTarget />
    </Flex>
  </Flex>
</template>

<style scoped>
/* A column of bar, optional banner and body; the body takes whatever height is left */
.default-layout {
  height: 100dvh;
  min-width: 0;
}

/* ---------- Body: sidebar, main, drawer ---------- */
.default-layout-body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: clip;
}

.default-layout-main {
  flex: 1;
  min-width: 0;
  container: main / inline-size;
}
</style>
