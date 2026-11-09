<script setup>
import { useVariant } from '@/composables/useVariant.js';
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

const props = defineProps({
  ...makeTypeProps(),
  ...makeVariantProps({ variant: { default: 'solid' } }),
  /** The element to render, such as `section`, `nav` or `aside`. */
  tag: { type: String, default: 'div' },
  /** The fill of a solid sheet of the `default` type. A sheet with a colored type ignores it. */
  color: {
    type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'sidebar' | 'transparent' | 'primary-soft' | 'secondary-soft'>} */ (
      String
    ),
    default: 'surface',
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
});

const { variantClass, typeAttrs } = useVariant(props, 'sheet');

const sides = { t: 'top', b: 'bottom', s: 'start', e: 'end' };
</script>

<template>
  <component
    :is="props.tag"
    v-bind="typeAttrs"
    :class="[
      'sheet',
      variantClass,
      `sheet-color-${props.color}`,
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
  --sheet-color: var(--surface);
}

.sheet-color-surface-2 {
  --sheet-color: var(--surface-2);
}

.sheet-color-bg {
  --sheet-color: var(--bg);
}

.sheet-color-sidebar {
  --sheet-color: var(--sidebar);
}

.sheet-color-transparent {
  --sheet-color: transparent;
}

.sheet-color-primary-soft {
  --sheet-color: var(--primary-soft);
}

.sheet-color-secondary-soft {
  --sheet-color: var(--secondary-soft);
}

.sheet-variant-solid {
  background: var(--type);
  color: var(--on-type);
}

.sheet-variant-solid[data-type='default'] {
  background: var(--sheet-color);
  color: var(--text);
}

.sheet-variant-soft {
  background: var(--type-tint);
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
  border: 1px solid var(--type);
}

.sheet-variant-outline[data-type='default'] {
  border-color: var(--border-strong);
}

/* The ghost and plain variants paint nothing: a sheet is not interactive, so it has no state to show. */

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
