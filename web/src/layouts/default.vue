<script setup>
import AppBar from '@/components/shells/AppBar.vue';
import OfflineBanner from '@/components/shells/OfflineBanner.vue';
import Scrim from '@/components/shells/Scrim.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';

defineProps({
  overlay: { type: String, default: null },
  code: { type: String, default: '' },
  mobile: { type: Boolean, default: false },
  sideShown: { type: Boolean, default: false },
  connected: { type: Boolean, default: true },
});

const emit = defineEmits([
  'toggle-side',
  'palette',
  'shortcuts',
  'settings',
  'navigate',
  'close-sheet',
  'retry',
]);
</script>

<template>
  <div class="dk-app" :inert="!!overlay">
    <AppBar
      :side-shown="sideShown"
      @toggle-side="emit('toggle-side')"
      @palette="emit('palette')"
      @shortcuts="emit('shortcuts')"
      @settings="emit('settings')"
    />
    <FadeTransition>
      <OfflineBanner v-if="!connected" @retry="emit('retry')" />
    </FadeTransition>
    <div class="dk-body">
      <FadeTransition>
        <Sidebar v-if="sideShown" :inert="!!code" @settings="emit('settings')" @navigate="emit('navigate')" />
      </FadeTransition>
      <main id="main" class="dk-main" :inert="!!code || (mobile && sideShown)">
        <slot />
      </main>
      <FadeTransition>
        <Scrim v-if="mobile && sideShown" @close="emit('close-sheet')" />
      </FadeTransition>
      <div id="dk-overlays"></div>
    </div>
  </div>
</template>
