<script setup>
import Button from '@/components/controls/Button.vue'
import IconKeyboard from '@/components/icons/IconKeyboard.vue'
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue'
import IconSettings from '@/components/icons/IconSettings.vue'
import CommandPaletteTrigger from '@/components/command/CommandPaletteTrigger.vue'
import { useMeta } from '@/composables/useMeta.js'
import { useLiveUpdates } from '@/composables/useLiveUpdates.js'
import { useLivePulse } from '@/composables/useLivePulse.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

const { meta } = useMeta()
const { connected } = useLiveUpdates()
const { ringing } = useLivePulse();
const { shown, toggle } = useSidebar();
const { open: openShortcuts } = useShortcutsModal();
const { open: openSettings } = useSettingsModal();
</script>

<template>
  <header class="dk-bar">
    <div class="dk-bar-start">
      <Button
        icon-only
        aria-label="Toggle sidebar"
        aria-controls="side"
        :aria-expanded="shown"
        data-tip="Toggle sidebar ([)"
        @click="toggle()"
      >
        <IconPanelLeft />
      </Button>
      <router-link v-if="meta" class="dk-brand" to="/board" :aria-label="`${meta.name} board, key ${meta.key}`">
        <b>{{ meta.name }}</b><span class="badge" title="Ticket key">{{ meta.key }}</span>
      </router-link>
    </div>
    <CommandPaletteTrigger />
    <div class="dk-bar-end">
      <span
        :class="['dk-live', { off: !connected, pulse: ringing }]"
        role="status"
        :title="connected ? 'Watching the ticket files for changes' : 'The connection to diskette serve is down'"
      >
        <span class="status-dot" aria-hidden="true"></span><span class="txt">{{ connected ? 'Live' : 'Offline' }}</span>
      </span>
      <Button
        icon-only
        class="dk-keys-btn"
        aria-label="Keyboard shortcuts"
        data-tip="Keyboard shortcuts (?)"
        @click="openShortcuts()"
      >
        <IconKeyboard />
      </Button>
      <Button icon-only aria-label="Settings" data-tip="Settings" @click="openSettings()">
        <IconSettings />
      </Button>
    </div>
  </header>
</template>
