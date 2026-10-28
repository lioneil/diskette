<script setup>
import { ref, watch } from 'vue'
import Icon from '../icons/Icon.vue'
import CommandCentre from './CommandCentre.vue'
import { useMeta } from '../../composables/useMeta.js'
import { useLiveUpdates } from '../../composables/useLiveUpdates.js'

defineProps({ sideShown: { type: Boolean, default: true } })
defineEmits(['toggle-side', 'palette', 'shortcuts', 'settings'])

const { meta } = useMeta()
const { connected, pulse } = useLiveUpdates()

// A change arriving makes the Live pill ring once.
const ringing = ref(false)
let timer
watch(pulse, () => {
  ringing.value = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    ringing.value = false
  }, 900)
})
</script>

<template>
  <header class="dk-bar">
    <div class="dk-bar-start">
      <button
        class="btn ghost icon-only sm"
        type="button"
        aria-label="Toggle sidebar"
        aria-controls="side"
        :aria-expanded="sideShown"
        data-tip="Toggle sidebar ([)"
        @click="$emit('toggle-side')"
      >
        <Icon name="panel-left" />
      </button>
      <router-link v-if="meta" class="dk-brand" to="/board" :aria-label="`${meta.name} board, key ${meta.key}`">
        <b>{{ meta.name }}</b><span class="badge" title="Ticket key">{{ meta.key }}</span>
      </router-link>
    </div>
    <CommandCentre @open="$emit('palette')" />
    <div class="dk-bar-end">
      <span
        :class="['dk-live', { off: !connected, pulse: ringing }]"
        role="status"
        :title="connected ? 'Watching the ticket files for changes' : 'The connection to diskette serve is down'"
      >
        <span class="status-dot" aria-hidden="true"></span><span class="txt">{{ connected ? 'Live' : 'Offline' }}</span>
      </span>
      <button
        class="btn ghost icon-only sm dk-keys-btn"
        type="button"
        aria-label="Keyboard shortcuts"
        data-tip="Keyboard shortcuts (?)"
        @click="$emit('shortcuts')"
      >
        <Icon name="keyboard" />
      </button>
      <button class="btn ghost icon-only sm" type="button" aria-label="Settings" data-tip="Settings" @click="$emit('settings')">
        <Icon name="settings" />
      </button>
    </div>
  </header>
</template>
