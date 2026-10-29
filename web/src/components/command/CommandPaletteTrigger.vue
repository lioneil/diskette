<script setup>
import IconSearch from '@/components/icons/IconSearch.vue';
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/controls/Kbd.vue';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { usePlatform } from '@/composables/usePlatform.js';

const { isMac } = usePlatform();
const { open } = useCommandPalette();
</script>

<template>
  <Button variant="bare" class="dk-command" aria-haspopup="dialog" aria-keyshortcuts="Control+P Meta+P" @click="open()">
    <span class="lbl"><IconSearch /><span>Search diskette</span></span>
    <Kbd>{{ isMac ? '⌘ P' : 'Ctrl P' }}</Kbd>
  </Button>
</template>

<style scoped>
/* The command center: a search-shaped button in the middle of the bar */
.dk-command {
  display: flex;
  align-items: center;
  gap: 8px;
  width: clamp(240px, 38vw, 560px);
  height: 30px;
  padding: 0 5px 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--bg);
  color: var(--text-dim);
  font: inherit;
  font-size: var(--fs-md);
  cursor: pointer;
  transition:
    background var(--dur-instant) var(--ease),
    border-color var(--dur-instant) var(--ease),
    color var(--dur-instant) var(--ease);
}
.dk-command:hover {
  background: var(--hover);
  color: var(--text);
}
.dk-command .i {
  width: 15px;
  height: 15px;
}
.dk-command .lbl {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-command .kbd {
  height: 20px;
  font-size: 11px;
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .dk-command {
    width: 100%;
    height: 36px;
  }
  .dk-command .kbd {
    display: none;
  }
}
</style>
