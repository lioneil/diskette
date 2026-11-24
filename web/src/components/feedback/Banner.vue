<script setup>
import { computed, useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useCaretTo } from '@/composables/useCaretTo.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

// A full-width banner. With pointAt it grows a caret that points up at the element with that id.
const props = defineProps({
  ...makeColorProps({ color: { default: 'info' } }),
  ...makeVariantProps({ variant: { default: 'soft' } }),
  /** The heading line. */
  title: { type: String, required: true },
  /** A line of detail under the title. */
  body: { type: String, default: '' },
  /** The id of the element the caret points at; no caret without it. */
  pointAt: { type: String, default: '' },
  /** `alert` interrupts a screen reader and `status` waits for a pause. */
  role: { type: /** @type {import('vue').PropType<'alert' | 'status'>} */ (String), default: 'alert' },
  /** Drops the shrink lock and the enter and leave animations, for a banner inside another surface. */
  inset: { type: Boolean, default: false },
  /** The edge the banner sits on, which takes the border that faces the content. */
  location: { type: /** @type {import('vue').PropType<'top' | 'bottom'>} */ (String), default: 'top' },
});

const { variantClass } = useVariant(props, 'banner');
/** The divider faces the content; a plain banner draws none. */
const dividerSides = /** @type {const} */ ({ top: 'b', bottom: 't' });
const divider = computed(() => (props.variant === 'plain' ? false : dividerSides[props.location]));
const root = useTemplateRef('root');
const caretStyle = useCaretTo(useComponentElement(root), props.pointAt);
</script>

<template>
  <Sheet
    ref="root"
    :color="color"
    :variant="variant"
    rounded="none"
    :border="divider"
    :role="role"
    :style="caretStyle"
    :class="['banner', variantClass, { 'banner-pointing': pointAt, 'banner-inset': inset }]"
  >
    <Flex align="start" gap="default" class="banner-row">
      <slot name="icon" />
      <Flex direction="column" gap="x-small" class="banner-text">
        <strong class="banner-title">{{ title }}</strong>
        <p v-if="body" class="banner-body">{{ body }}</p>
        <slot />
      </Flex>
      <Flex v-if="$slots.actions" gap="small" class="banner-actions"><slot name="actions" /></Flex>
    </Flex>
  </Sheet>
</template>

<style scoped>
.banner {
  flex-shrink: 0;
  padding: 10px 16px;
  font-size: var(--fs-md);
  line-height: 1.45;
}

.banner-inset {
  flex-shrink: initial;
}

.banner-text {
  flex: 1;
}

@media (max-width: 760px) {
  .banner-row {
    flex-wrap: wrap;
  }

  .banner-actions {
    flex-basis: 100%;
  }
}

.banner-title {
  font-weight: 600;
}

.banner-body {
  margin: 0;
}

.banner :slotted(svg) {
  flex-shrink: 0;
  margin-top: 1px;
  color: var(--color);
}

.banner-variant-solid :slotted(svg) {
  color: inherit;
}

.banner.fade-transition-entering:not(.banner-inset) {
  animation: drop var(--dur) var(--ease-out);
}

.banner.fade-transition-leaving:not(.banner-inset) {
  animation: fade-out 140ms var(--ease) forwards;
}

@media (prefers-reduced-motion: reduce) {
  .banner {
    animation: none !important;
  }
}

/* The caret points up at the target element; the banner root sets no z-index, so the caret draws over what is above it.
   The clip keeps the half above the banner's top edge, and the fill is the banner's color over the page, since the soft
   tints are translucent and would otherwise take the color of the bar behind the caret. The border-box sizing keeps the
   1px edges inside the 12px box, so they end on the line above the banner. */
.banner-pointing {
  position: relative;
}

.banner-pointing::before {
  content: '';
  position: absolute;
  box-sizing: border-box;
  top: -6px;
  left: calc(var(--caret-x, 50%) - 6px);
  width: 12px;
  height: 12px;
  background: var(--bg);
  border-top: 1px solid var(--border);
  border-left: 1px solid var(--border);
  border-top-left-radius: 2px;
  clip-path: polygon(0 0, 100% 0, 0 100%);
  transform: rotate(45deg);
  z-index: var(--z-sticky);
}

/* The caret fills match each variant */
.banner-variant-soft.banner-pointing::before {
  background: linear-gradient(var(--color-tint), var(--color-tint)), var(--bg);
}

.banner-variant-solid.banner-pointing::before {
  background: var(--color);
}

/* The default solid banner is the white surface Sheet draws */
.banner-variant-solid[data-color='default'].banner-pointing::before {
  background: var(--surface);
}

/* An outline banner's caret continues the border in the color; plain draws no edge */
.banner-variant-outline.banner-pointing::before {
  border-color: var(--color);
}

.banner-variant-outline[data-color='default'].banner-pointing::before {
  border-color: var(--border-strong);
}

.banner-variant-plain.banner-pointing::before {
  border-color: transparent;
}
</style>
