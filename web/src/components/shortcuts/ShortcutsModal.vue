<script setup>
import { onMounted, ref } from 'vue'
import IconX from '@/components/icons/IconX.vue'
import Kbd from '@/components/controls/Kbd.vue'
import { useEscapeClose } from '@/composables/useEscapeClose.js'
import { useFocusTrap } from '@/composables/useFocusTrap.js'

const emit = defineEmits(['close'])
const dialog = ref(null)
const closeBtn = ref(null)

useEscapeClose(() => emit('close'))
useFocusTrap(dialog, () => true)
onMounted(() => closeBtn.value?.focus())
</script>

<template>
  <div class="backdrop dk-shortcuts" @mousedown.self="emit('close')">
    <div ref="dialog" class="dialog" role="dialog" aria-modal="true" aria-labelledby="keys-title">
      <div class="dialog-head">
        <h2 id="keys-title" class="dialog-title">Keyboard shortcuts</h2>
        <button ref="closeBtn" class="btn ghost icon-only sm" type="button" aria-label="Close" @click="emit('close')">
          <IconX />
        </button>
      </div>
      <div class="dialog-body">
        <dl class="dk-keys">
          <dt>Search tickets</dt><dd><Kbd mod /><Kbd>K</Kbd></dd>
          <dt>Run a command</dt><dd><Kbd mod /><Kbd>Shift</Kbd><Kbd>P</Kbd></dd>
          <dt>Open settings</dt><dd><Kbd mod /><Kbd>,</Kbd></dd>
          <dt>Filter the board</dt><dd><Kbd>/</Kbd></dd>
          <dt>Move between cards</dt><dd><Kbd>←</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>→</Kbd></dd>
          <dt>Open the focused ticket</dt><dd><Kbd>Enter</Kbd></dd>
          <dt>Close the ticket or a dialog</dt><dd><Kbd>Esc</Kbd></dd>
          <dt>Toggle the sidebar</dt><dd><Kbd>[</Kbd></dd>
          <dt>Show this list</dt><dd><Kbd>?</Kbd></dd>
        </dl>
      </div>
    </div>
  </div>
</template>
