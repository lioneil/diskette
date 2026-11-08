<script setup>
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

const props = defineProps(
  makeTypeProps(
    makeVariantProps({
      /** The element to render, such as `section`, `nav` or `aside`. */
      tag: { type: String, default: 'div' },
      /** The background of a neutral surface. A sheet with a `type` paints that type instead. */
      color: {
        type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'primary' | 'secondary' | 'transparent' | 'sidebar'>} */ (
          String
        ),
        default: 'surface',
      },
      /** With a `type`: `soft` fills with its 14% tint, `solid` fills with the type color, `outline` draws a type-colored border, and `ghost` paints nothing. */
      variant: {
        type: /** @type {import('vue').PropType<'soft' | 'solid' | 'outline' | 'ghost'>} */ (String),
        default: 'soft',
      },
      /** Which borders to draw: `true` for all sides, or one side: `t` top, `b` bottom, `s` inline start, `e` inline end. */
      border: {
        type: /** @type {import('vue').PropType<boolean | 't' | 'b' | 's' | 'e'>} */ ([Boolean, String]),
        default: false,
      },
      /** The color of the border. */
      borderColor: {
        type: /** @type {import('vue').PropType<'default' | 'strong'>} */ (String),
        default: 'default',
      },
      /** The corner radius, on the radius token scale. */
      rounded: {
        type: /** @type {import('vue').PropType<'none' | 'x-small' | 'control' | 'small' | 'button' | 'float' | 'default' | 'dialog' | 'x-large' | 'pill'>} */ (
          String
        ),
        default: 'none',
      },
      /** The shadow, on the shadow token scale. */
      elevation: {
        type: /** @type {import('vue').PropType<'none' | 'rest' | 'raise' | 'toast' | 'float' | 'dialog' | 'panel'>} */ (
          String
        ),
        default: 'none',
      },
    }),
  ),
);

const sides = { t: 'top', b: 'bottom', s: 'start', e: 'end' };
</script>

<template>
  <component
    :is="props.tag"
    :class="[
      'sheet',
      props.type ? [`sheet-type-${props.type}`, `sheet-variant-${props.variant}`] : `sheet-color-${props.color}`,
      props.border === true ? 'sheet-border' : props.border && `sheet-border-${sides[props.border]}`,
      { [`sheet-border-color-${props.borderColor}`]: props.borderColor !== 'default' },
      { [`sheet-rounded-${props.rounded}`]: props.rounded !== 'none' },
      { [`sheet-elevation-${props.elevation}`]: props.elevation !== 'none' },
    ]"
  >
    <slot />
  </component>
</template>

<style scoped>
.sheet {
  color: var(--text);
}

.sheet-color-surface {
  background: var(--surface);
}

.sheet-color-surface-2 {
  background: var(--surface-2);
}

.sheet-color-bg {
  background: var(--bg);
}

.sheet-color-primary {
  background: var(--primary-soft);
}

.sheet-color-secondary {
  background: var(--secondary-soft);
}

.sheet-color-transparent {
  background: transparent;
}

.sheet-color-sidebar {
  background: var(--sidebar);
}

.sheet-type-primary {
  --sheet-type: var(--primary);
  --sheet-type-tint: var(--primary-tint);
}

.sheet-type-info {
  --sheet-type: var(--info);
  --sheet-type-tint: var(--info-tint);
}

.sheet-type-success {
  --sheet-type: var(--success);
  --sheet-type-tint: var(--success-tint);
}

.sheet-type-warning {
  --sheet-type: var(--warning);
  --sheet-type-tint: var(--warning-tint);
}

.sheet-type-error {
  --sheet-type: var(--error);
  --sheet-type-tint: var(--error-tint);
}

.sheet-variant-soft {
  background: var(--sheet-type-tint);
}

.sheet-variant-solid {
  background: var(--sheet-type);
  color: var(--on-accent);
}

.sheet-border {
  border: 1px solid var(--border);
}

.sheet-border-top {
  border-top: 1px solid var(--border);
}

.sheet-border-bottom {
  border-bottom: 1px solid var(--border);
}

.sheet-border-start {
  border-inline-start: 1px solid var(--border);
}

.sheet-border-end {
  border-inline-end: 1px solid var(--border);
}

.sheet-border-color-strong {
  border-color: var(--border-strong);
}

.sheet-variant-outline {
  border: 1px solid var(--sheet-type);
}

.sheet-rounded-x-small {
  border-radius: var(--radius-xs);
}

.sheet-rounded-control {
  border-radius: var(--radius-control);
}

.sheet-rounded-small {
  border-radius: var(--radius-sm);
}

.sheet-rounded-button {
  border-radius: var(--radius-btn);
}

.sheet-rounded-float {
  border-radius: var(--radius-float);
}

.sheet-rounded-default {
  border-radius: var(--radius);
}

.sheet-rounded-dialog {
  border-radius: var(--radius-dialog);
}

.sheet-rounded-x-large {
  border-radius: var(--radius-xl);
}

.sheet-rounded-pill {
  border-radius: var(--radius-pill);
}

.sheet-elevation-rest {
  box-shadow: var(--shadow-rest);
}

.sheet-elevation-raise {
  box-shadow: var(--shadow-raise);
}

.sheet-elevation-toast {
  box-shadow: var(--shadow-toast);
}

.sheet-elevation-float {
  box-shadow: var(--shadow-float);
}

.sheet-elevation-dialog {
  box-shadow: var(--shadow-dialog);
}

.sheet-elevation-panel {
  box-shadow: var(--shadow-panel);
}
</style>
