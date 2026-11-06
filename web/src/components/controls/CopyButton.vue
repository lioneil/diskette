<script setup>
import IconCheck from '@/components/icons/IconCheck.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import Button from './Button.vue';
import { useCopyFeedback } from '@/composables/useCopyFeedback.js';

/** An icon button that copies, then shows a check for a moment once the clipboard has the text. */
const props = defineProps({
  /** A function resolving to whether the copy worked, as `useClipboard`'s do. */
  copy: { type: Function, required: true },
  /** The icon component shown until the copy is fresh. */
  icon: { type: Object, default: () => IconCopy },
});

const { isCopied, onClick } = useCopyFeedback(() => props.copy());
</script>

<template>
  <Button icon class="copy-button" :class="{ 'copy-button-copied': isCopied }" @click.prevent.stop="onClick">
    <Transition name="copy-button" mode="out-in">
      <IconCheck v-if="isCopied" key="check" />
      <component :is="icon" v-else key="icon" />
    </Transition>
  </Button>
</template>

<style scoped>
/* A copy button swaps its icon for a check while the copy is fresh. scale leaves the accordion's transform rules alone. */
.copy-button.copy-button-copied {
  color: var(--success);
}
.copy-button-enter-active,
.copy-button-leave-active {
  transition:
    opacity 110ms var(--ease),
    scale 160ms var(--ease-out);
}
.copy-button-enter-from,
.copy-button-leave-to {
  opacity: 0;
  scale: 0.4;
}
</style>
