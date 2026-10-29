<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppBar from '@/components/shells/AppBar.vue';
import OfflineBanner from '@/components/shells/OfflineBanner.vue';
import Scrim from '@/components/shells/Scrim.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSidebar } from '@/composables/useSidebar.js';

const route = useRoute();
const ticketOpen = computed(() => !!route.params.code);
const { isAnyOpen } = useOverlay();
const { shown, isPhone, closeSheet } = useSidebar();
const { connected, retry } = useLiveUpdates();
</script>

<template>
  <div class="dk-app" :inert="isAnyOpen">
    <AppBar />
    <FadeTransition>
      <OfflineBanner v-if="!connected" @retry="retry()" />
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
