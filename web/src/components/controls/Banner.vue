<script setup>
import { useTemplateRef } from 'vue';
import { useCaretTo } from '@/composables/useCaretTo.js';

// A full-width banner. With pointAt it grows a caret that points up at the element with that id.
const props = defineProps({
  variant: {
    type: String,
    default: 'info',
    validator: (/** @type {string} */ v) => ['info', 'success', 'warning', 'error'].includes(v),
  },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  pointAt: { type: String, default: '' },
});

const root = useTemplateRef('root');
const caretStyle = useCaretTo(root, props.pointAt);
</script>

<template>
  <div ref="root" class="callout dk-banner" :class="[variant, { pointing: pointAt }]" role="alert" :style="caretStyle">
    <slot name="icon" />
    <span class="callout-title">{{ title }}</span>
    <span v-if="body" class="callout-body">{{ body }}</span>
    <span v-if="$slots.actions" class="callout-actions"><slot name="actions" /></span>
  </div>
</template>

<style scoped>
.dk-banner {
  flex-shrink: 0;
  margin: 0;
  border-radius: 0;
  border-bottom: 1px solid var(--border);
}
.dk-banner.callout {
  padding: 10px 16px;
  align-items: center;
}
.dk-banner .callout-actions {
  grid-column: 3;
  grid-row: 1 / span 2;
  margin: 0;
}
.dk-banner code {
  font-family: var(--font-mono);
  font-size: 0.92em;
}
.dk-banner.dk-entering {
  animation: dk-drop var(--dur) var(--ease-out);
}
.dk-banner.dk-leaving {
  animation: dk-fade-out 140ms var(--ease) forwards;
}
/* The caret points up at the target element; the banner root sets no z-index, so the caret draws over what is above it */
.dk-banner.pointing {
  position: relative;
}
.dk-banner.pointing::before {
  content: '';
  position: absolute;
  top: -6px;
  left: calc(var(--caret-x, 50%) - 6px);
  width: 12px;
  height: 12px;
  background: inherit;
  border-top: 1px solid var(--border);
  border-left: 1px solid var(--border);
  border-top-left-radius: 2px;
  transform: rotate(45deg);
  z-index: var(--z-sticky);
}
</style>
