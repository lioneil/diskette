<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import { useToast } from '@/composables/useToast.js';

const { toasts, pause, resume, perform } = useToast();
</script>

<template>
  <Flex align="center" aria-live="polite" class="toaster" direction="column" gap="small" role="status">
    <Sheet
      v-for="t in toasts"
      :key="t.id"
      :class="['toaster-toast', { 'toaster-toast-leaving': t.leaving }]"
      border
      border-color="strong"
      elevation="toast"
      rounded="small"
      @focusin="pause(t.id, 'focus')"
      @focusout="resume(t.id, 'focus')"
      @pointerenter="pause(t.id, 'pointer')"
      @pointerleave="resume(t.id, 'pointer')"
    >
      <Flex :data-color="t.kind" align="center" class="toaster-row" gap="default">
        <IconCheck v-if="t.kind === 'success'" size="large" /><IconInfo v-else size="large" />
        <Block class="toaster-message" tag="span">{{ t.message }}</Block>
        <Button v-if="t.action" class="toaster-action" @click="perform(t.id)">{{ t.action.label }}</Button>
      </Flex>
    </Sheet>
  </Flex>
</template>

<style scoped>
.toaster {
  position: fixed;
  top: 18px;
  right: 0;
  left: 0;
  z-index: var(--z-toast);
  pointer-events: none;
}

.toaster-toast {
  min-width: 240px;
  max-width: 380px;
  padding: 11px 12px 11px 13px;
  pointer-events: auto;
  animation: toaster-in var(--dur-slow) var(--ease-out);
}

.toaster-toast.toaster-toast-leaving {
  opacity: 0;
  transform: translateY(-10px);
  transition: all var(--dur) var(--ease);
}

.toaster-row svg {
  color: var(--color);
}

/* A long path has no space to break at */
.toaster-message {
  flex: 1;
  font-size: var(--fs-md);
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.toaster-action {
  flex-shrink: 0;
  color: var(--accent);
  font-weight: 600;
}

@keyframes toaster-in {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
}
</style>
