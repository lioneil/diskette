<script setup>
import Button from '@/components/controls/Button.vue';
import IconRefreshCw from '@/components/icons/IconRefreshCw.vue';
import IconUnplug from '@/components/icons/IconUnplug.vue';

defineEmits(['retry']);
</script>

<template>
  <div class="callout warning dk-banner" role="alert">
    <IconUnplug />
    <span class="callout-title">Can't reach <code>diskette serve</code>. Retrying.</span>
    <span class="callout-body"
      >The board shows what it last loaded and reconnects on its own. If the server stopped, run
      <code>diskette serve</code> in the project folder again.</span
    >
    <span class="callout-actions">
      <Button variant="outline" size="xs" @click="$emit('retry')"> <IconRefreshCw class="s14" /> Retry now </Button>
    </span>
  </div>
</template>
