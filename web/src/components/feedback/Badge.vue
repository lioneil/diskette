<script setup>
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/** A small pill that holds a count or a short word. With no color it is neutral. */
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps(),
});

const { variantClass, colorAttrs } = useVariant(props, 'badge');
</script>

<template>
  <span :class="['badge', variantClass]" v-bind="colorAttrs"><slot /></span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 18px;
  height: 18px;
  margin: 0;
  padding: 0 6px;
  border-radius: 9px;
  font-family: var(--font-sans);
  font-size: var(--fs-2xs);
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.badge-variant-solid {
  background: var(--color);
  color: var(--on-color);
}

/* The default color is the white pill with a gray border, as on Button */
.badge-variant-solid[data-color='default'] {
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text);
}

.badge-variant-soft {
  background: var(--color-tint);
  color: color-mix(in srgb, var(--color-label) 70%, var(--text));
}

/* The neutral soft badge keeps the dim label on the hover gray */
.badge-variant-soft[data-color='default'] {
  color: var(--color-label);
}

.badge-variant-outline {
  border: 1px solid var(--color);
  color: var(--color-label);
}

.badge-variant-outline[data-color='default'] {
  border-color: var(--border-strong);
}

.badge-variant-ghost {
  color: var(--color-label);
}

/* No box: the label lines up with the text around it */
.badge-variant-plain {
  min-width: 0;
  padding: 0;
  color: var(--color);
}
</style>
