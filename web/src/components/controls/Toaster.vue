<script setup>
import IconCheck from '@/components/icons/IconCheck.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import Button from '@/components/controls/Button.vue';
import { useToast } from '@/composables/useToast.js';

const { toasts, pause, resume, perform } = useToast();
</script>

<template>
  <div class="toaster" role="status" aria-live="polite">
    <div
      v-for="t in toasts"
      :key="t.id"
      :class="['toast', t.kind, { leaving: t.leaving }]"
      @pointerenter="pause(t.id, 'pointer')"
      @pointerleave="resume(t.id, 'pointer')"
      @focusin="pause(t.id, 'focus')"
      @focusout="resume(t.id, 'focus')"
    >
      <IconCheck v-if="t.kind === 'success'" /><IconInfo v-else />
      <span class="msg">{{ t.message }}</span>
      <Button v-if="t.action" class="dk-toast-action" @click="perform(t.id)">{{ t.action.label }}</Button>
    </div>
  </div>
</template>

<style scoped>
.dk-toast-action {
  flex-shrink: 0;
  color: var(--accent);
  font-weight: 600;
}
</style>
