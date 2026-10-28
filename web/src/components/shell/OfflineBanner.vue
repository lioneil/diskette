<script setup>
import Icon from '../icons/Icon.vue'

defineEmits(['retry'])
</script>

<template>
  <div class="callout warning dk-banner" role="alert">
    <Icon name="unplug" />
    <span class="callout-title">Can't reach <code>diskette serve</code>. Retrying.</span>
    <span class="callout-body">The board shows what it last loaded and reconnects on its own. If the server stopped, run <code>diskette serve</code> in the project folder again.</span>
    <span class="callout-actions">
      <button class="btn outline xs" type="button" @click="$emit('retry')">
        <Icon class="s14" name="refresh-cw" /> Retry now
      </button>
    </span>
  </div>
</template>
