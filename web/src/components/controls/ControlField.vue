<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: { default: 'outline' } }),
  /** Whether the control is invalid. */
  invalid: { type: Boolean, default: false },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
});
// The root Sheet takes the color to set `data-color` and draws the border and radius. It is passed `variant="plain"` so it
// paints nothing, because a field's fill, focus and disabled looks are its own.
const { variantClass } = useVariant(props, 'control-field');
</script>

<template>
  <Sheet
    :color="color"
    variant="plain"
    :border="variant !== 'plain'"
    border-color="strong"
    :rounded="variant === 'plain' ? 'none' : 'control'"
    :class="['control-field', variantClass, { 'control-field-invalid': invalid, 'control-field-disabled': disabled }]"
  >
    <Flex align="center" gap="none" class="control-field-row">
      <Flex v-if="$slots.prepend" tag="span" align="center" gap="small" class="control-field-prepend"
        ><slot name="prepend"
      /></Flex>
      <slot />
      <Flex v-if="$slots.append" tag="span" align="center" gap="none" class="control-field-append"
        ><slot name="append"
      /></Flex>
    </Flex>
  </Sheet>
</template>

<style scoped>
.control-field {
  --control-field-focus: var(--color);
  --control-field-dim: var(--text-dim);
  width: 100%;
  min-width: 0;
  caret-color: var(--control-field-focus);
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease),
    background var(--dur-fast) var(--ease);
}

/* The default color focuses in the accent and keeps the text-colored caret */
.control-field[data-color='default'] {
  --control-field-focus: var(--accent);
  caret-color: auto;
}

/* Outline: the gray well with the strong border, and the focus border and ring */
.control-field-variant-outline {
  background: var(--bg);
}

.control-field-variant-outline:focus-within {
  border-color: var(--control-field-focus);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--control-field-focus) 14%, transparent);
}

/* Solid: the color as the fill with on-color text, one brightness step on hover, and a deeper ring on focus */
.control-field-variant-solid {
  --control-field-dim: color-mix(in srgb, var(--on-color) 72%, transparent);
  border-color: transparent;
  background: var(--color);
  color: var(--on-color);
}

.control-field-variant-solid:not(.control-field-disabled):hover {
  filter: var(--hover-filter);
}

.control-field-variant-solid:focus-within {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color) 28%, transparent);
}

/* The default color is the regular white field with the strong border and the accent focus */
.control-field-variant-solid[data-color='default'] {
  --control-field-dim: var(--text-dim);
  border-color: var(--border-strong);
  background: var(--surface);
  color: var(--text);
}

.control-field-variant-solid[data-color='default']:not(.control-field-disabled):hover {
  filter: none;
}

.control-field-variant-solid[data-color='default']:focus-within {
  border-color: var(--control-field-focus);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--control-field-focus) 14%, transparent);
}

/* Soft: the tint as the fill, deeper on hover, and the focus border and ring */
.control-field-variant-soft {
  border-color: transparent;
  background: var(--color-tint);
}

.control-field-variant-soft:not(.control-field-disabled):hover {
  background: var(--color-tint-hover);
}

.control-field-variant-soft:focus-within {
  border-color: var(--control-field-focus);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--control-field-focus) 14%, transparent);
}

/* Ghost: no box at rest, the tint on hover, and the tint with the focus border on focus */
.control-field-variant-ghost {
  border-color: transparent;
}

.control-field-variant-ghost:not(.control-field-disabled):hover,
.control-field-variant-ghost:focus-within {
  background: var(--color-tint);
}

.control-field-variant-ghost:focus-within {
  border-color: var(--control-field-focus);
}

/* Plain: a bare field. Sheet draws no border and no radius for it, and the variant paints nothing. */

/* An invalid field takes the error border, and the error ring on focus */
.control-field-invalid:not(.control-field-variant-plain) {
  border-color: var(--error);
}

.control-field-invalid:not(.control-field-variant-plain):focus-within {
  border-color: var(--error);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--error) 18%, transparent);
}

/* A disabled field is the gray well in every variant but plain */
.control-field-disabled:not(.control-field-variant-plain) {
  --control-field-dim: var(--text-dim);
  background: var(--surface-2);
  color: var(--text);
  filter: none;
}

.control-field-disabled:not(.control-field-variant-plain, .control-field-invalid) {
  border-color: var(--border-strong);
}

.control-field-row {
  width: 100%;
  height: 100%;
  min-width: 0;
}

:where(.control-field-prepend),
:where(.control-field-append) {
  flex-shrink: 0;
}

.control-field-prepend > :slotted(svg) {
  font-size: 16px;
  color: var(--control-field-dim);
}
</style>
