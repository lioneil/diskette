<script setup>
import IconSearch from '@/components/icons/IconSearch.vue'
import Button from '@/components/controls/Button.vue'
import Kbd from '@/components/controls/Kbd.vue'
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { usePlatform } from '@/composables/usePlatform.js';

const { isMac } = usePlatform();
const { open } = useCommandPalette();
</script>

<template>
  <Button
    variant="bare"
    class="dk-command"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+K Meta+K"
    @click="open()"
  >
    <span class="lbl"><IconSearch /><span>Search diskette</span></span>
    <Kbd>{{ isMac ? '⌘ K' : 'Ctrl K' }}</Kbd>
  </Button>
</template>
