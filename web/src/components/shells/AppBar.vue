<script setup>
import Button from '@/components/controls/Button.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import IconLock from '@/components/icons/IconLock.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import IconSettings from '@/components/icons/IconSettings.vue';
import CommandPaletteTrigger from '@/components/command/CommandPaletteTrigger.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useLivePulse } from '@/composables/useLivePulse.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

const { meta, canWrite } = useMeta();
const { connected } = useLiveUpdates();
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
        <b>{{ meta.name }}</b
        ><span class="badge" title="Ticket key">{{ meta.key }}</span>
      </router-link>
    </div>
    <CommandPaletteTrigger />
    <div class="dk-bar-end">
      <span
        v-if="meta && !canWrite"
        class="badge warning dk-readonly"
        role="img"
        aria-label="Read-only: only the machine serving this board can change tickets"
        data-tip="Only the machine serving this board can change tickets"
      >
        <IconLock /> <span class="txt-lbl">Read-only</span>
      </span>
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

<style scoped>
.dk-bar {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  height: 48px;
  padding: 0 10px;
  background: var(--sidebar);
  border-bottom: 1px solid var(--border);
  position: relative;
  z-index: var(--z-sticky);
}
.dk-bar-start,
.dk-bar-end {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.dk-bar-end {
  justify-content: flex-end;
}
.dk-bar [data-tip]::after {
  top: calc(100% + 8px);
  bottom: auto;
}
.dk-bar-end [data-tip]::after {
  left: auto;
  right: 0;
  transform: translate(0, 4px);
}
.dk-bar-end [data-tip]:hover::after,
.dk-bar-end [data-tip]:focus-visible::after {
  transform: none;
}
.dk-bar-start [data-tip]::after {
  left: 0;
  transform: translate(0, 4px);
}
.dk-bar-start [data-tip]:hover::after,
.dk-bar-start [data-tip]:focus-visible::after {
  transform: none;
}
.dk-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 6px;
  color: var(--heading);
  text-decoration: none;
  min-width: 0;
}
.dk-brand b {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.dk-readonly {
  margin-right: 6px;
  height: 28px;
  padding: 0 10px;
  gap: 5px;
  border-radius: var(--radius-pill);
  cursor: default;
}
.dk-readonly .i {
  width: 13px;
  height: 13px;
}
.dk-bar-end .dk-readonly[data-tip]::after {
  white-space: normal;
  width: max-content;
  max-width: 260px;
}

.dk-live {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 28px;
  padding: 0 10px;
  margin-right: 4px;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--success-soft);
  color: var(--success);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: default;
}
.dk-live .status-dot {
  --dot: var(--success);
}
.dk-live.off {
  background: var(--error-soft);
  color: var(--error);
}
.dk-live.off .status-dot {
  --dot: var(--error);
}
.dk-live.pulse .status-dot {
  animation: dk-pulse 900ms var(--ease-out);
}
@keyframes dk-pulse {
  0% {
    box-shadow: 0 0 0 0 var(--success);
  }
  100% {
    box-shadow: 0 0 0 6px transparent;
  }
}

@media (max-width: 760px) {
  .dk-bar {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 6px;
    padding: 0 6px;
  }
  .dk-brand,
  .dk-live .txt,
  .dk-bar .dk-keys-btn {
    display: none;
  }
  .dk-readonly {
    padding: 0 8px;
    margin-right: 0;
  }
  .dk-readonly .txt-lbl {
    display: none;
  }
  .dk-bar-end .dk-readonly[data-tip]::after {
    max-width: 200px;
  }
  .dk-live {
    padding: 0 9px;
    margin-right: 0;
  }
}
</style>
