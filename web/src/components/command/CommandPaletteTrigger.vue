<script setup>
import IconSearch from '@/components/icons/IconSearch.vue'
import Kbd from '@/components/controls/Kbd.vue'
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { usePlatform } from '@/composables/usePlatform.js';

const { isMac } = usePlatform();
const { open } = useCommandPalette();
</script>

<template>
  <button
    class="dk-command"
    type="button"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+K Meta+K"
    @click="open()"
  >
    <span class="lbl"><IconSearch /><span>Search diskette</span></span>
    <Kbd>{{ isMac ? '⌘ K' : 'Ctrl K' }}</Kbd>
  </button>
</template>
