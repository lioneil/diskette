<script setup>
import IconCheck from '@/components/icons/IconCheck.vue'
import IconInfo from '@/components/icons/IconInfo.vue'
import { useToast } from '../../composables/useToast.js'

const { toasts } = useToast()
</script>

<template>
  <div class="toaster" role="status" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" :class="['toast', t.kind, { leaving: t.leaving }]">
      <IconCheck v-if="t.kind === 'success'" /><IconInfo v-else />
      <span class="msg">{{ t.message }}</span>
    </div>
  </div>
</template>
