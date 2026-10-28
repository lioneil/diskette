<script setup>
import Icon from '../icons/Icon.vue'
import { useToast } from '../../composables/useToast.js'

const { toasts } = useToast()
</script>

<template>
  <div class="toaster" role="status" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" :class="['toast', t.kind, { leaving: t.leaving }]">
      <Icon :name="t.kind === 'success' ? 'check' : 'info'" />
      <span class="msg">{{ t.message }}</span>
    </div>
  </div>
</template>
