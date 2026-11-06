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
  /** `alert` interrupts a screen reader and `status` waits for a pause. */
  role: { type: /** @type {import('vue').PropType<'alert' | 'status'>} */ (String), default: 'alert' },
  /** Drops the shrink lock and the enter and leave animations, for a banner inside another surface. */
  inset: { type: Boolean, default: false },
  /** The edge the banner sits on, which takes the border that faces the content. */
  location: { type: /** @type {import('vue').PropType<'top' | 'bottom'>} */ (String), default: 'top' },
});

const root = useTemplateRef('root');
const caretStyle = useCaretTo(root, props.pointAt);
</script>

<template>
  <div
    ref="root"
    class="callout dk-banner"
    :class="[variant, { pointing: pointAt, 'banner-inset': inset, 'banner-location-bottom': location === 'bottom' }]"
    :role="role"
    :style="caretStyle"
  >
    <slot name="icon" />
    <span class="callout-title">{{ title }}</span>
    <span v-if="body" class="callout-body">{{ body }}</span>
    <span v-if="$slots.actions" class="callout-actions"><slot name="actions" /></span>
  </div>
</template>

<style scoped>
/* A banner's icon is 18px */
:slotted(svg) {
  font-size: 18px;
}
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
.banner-location-bottom {
  border-top: 1px solid var(--border);
  border-bottom: 0;
}
.banner-inset {
  flex-shrink: initial;
}
.dk-banner.dk-entering:not(.banner-inset) {
  animation: dk-drop var(--dur) var(--ease-out);
}
.dk-banner.dk-leaving:not(.banner-inset) {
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
