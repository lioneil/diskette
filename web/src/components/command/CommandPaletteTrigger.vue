<script setup>
import IconSearch from '@/components/icons/IconSearch.vue'
import Kbd from '@/components/controls/Kbd.vue'
import { isMac } from '@/composables/useShortcuts.js'

defineEmits(['open'])
</script>

<template>
  <button
    class="dk-command"
    type="button"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+K Meta+K"
    @click="$emit('open')"
  >
    <span class="lbl"><IconSearch /><span>Search diskette</span></span>
    <Kbd>{{ isMac ? '⌘ K' : 'Ctrl K' }}</Kbd>
  </button>
</template>
