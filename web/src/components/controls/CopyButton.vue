<script setup>
import IconCheck from '@/components/icons/IconCheck.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import Button from './Button.vue';
import { useCopyFeedback } from '@/composables/useCopyFeedback.js';

// An icon button that copies, then shows a check for a moment once the clipboard has the text.
// copy is a function resolving to whether the copy worked, as useClipboard's do.
const props = defineProps({
  copy: { type: Function, required: true },
  icon: { type: Object, default: () => IconCopy },
});

const { isCopied, onClick } = useCopyFeedback(() => props.copy());
</script>

<template>
  <Button icon-only class="dk-copy" :class="{ done: isCopied }" @click.prevent.stop="onClick">
    <Transition name="dk-copy" mode="out-in">
      <IconCheck v-if="isCopied" key="check" />
      <component :is="icon" v-else key="icon" />
    </Transition>
  </Button>
</template>

<style scoped>
/* A copy button swaps its icon for a check while the copy is fresh. scale leaves the accordion's transform rules alone. */
.btn.dk-copy.done {
  color: var(--success);
}
.dk-copy-enter-active,
.dk-copy-leave-active {
  transition:
    opacity 110ms var(--ease),
    scale 160ms var(--ease-out);
}
.dk-copy-enter-from,
.dk-copy-leave-to {
  opacity: 0;
  scale: 0.4;
}
</style>
