<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from '../icons/Icon.vue'
import Kbd from './Kbd.vue'
import { useFocusTrap } from '../../composables/useFocusTrap.js'

const emit = defineEmits(['close'])
const dialog = ref(null)
const closeBtn = ref(null)

function onKey(e) {
  if (e.key !== 'Escape') return
  e.preventDefault()
  e.stopPropagation()
  emit('close')
}

useFocusTrap(dialog, () => true)
onMounted(() => {
  document.addEventListener('keydown', onKey, true)
  closeBtn.value?.focus()
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKey, true))
</script>

<template>
  <div class="backdrop dk-shortcuts" @mousedown.self="emit('close')">
    <div ref="dialog" class="dialog" role="dialog" aria-modal="true" aria-labelledby="keys-title">
      <div class="dialog-head">
        <h2 id="keys-title" class="dialog-title">Keyboard shortcuts</h2>
        <button ref="closeBtn" class="btn ghost icon-only sm" type="button" aria-label="Close" @click="emit('close')">
          <Icon name="x" />
        </button>
      </div>
      <div class="dialog-body">
        <dl class="dk-keys">
          <dt>Search tickets</dt><dd><Kbd mod /><Kbd>K</Kbd></dd>
          <dt>Run a command</dt><dd><Kbd mod /><Kbd>Shift</Kbd><Kbd>P</Kbd></dd>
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
