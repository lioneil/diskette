<script setup>
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeTagProps } from '@/props/makeTagProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/**
 * A surface with a fill, borders, rounded corners and a shadow, which other surfaces such as a banner, a modal and a
 * popover are cut from.
 */
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'solid' }),
  ...makeTagProps(),
  /**
   * The fill of a solid sheet of the `default` color. A sheet with a contextual color ignores it. `chrome` is the fill of
   * the app bar and the page headers, and `field` is the fill of a field set on a bar.
   */
  bgColor: {
    type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'sidebar' | 'chrome' | 'field' | 'primary-soft'>} */ (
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
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'icon-x-small' | 'control' | 'small' | 'button' | 'float' | 'default' | 'dialog' | 'x-large' | 'pill'>} */ (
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

const { variantClass, colorAttrs } = useVariant(props, 'sheet');

const sides = { t: 'top', b: 'bottom', s: 'start', e: 'end' };
</script>

<template>
  <component
    :is="props.tag"
    v-bind="colorAttrs"
    :class="[
      'sheet',
      variantClass,
      `sheet-bg-color-${props.bgColor}`,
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

.sheet-bg-color-surface {
  --sheet-bg-color: var(--surface);
}

.sheet-bg-color-surface-2 {
  --sheet-bg-color: var(--surface-2);
}

.sheet-bg-color-bg {
  --sheet-bg-color: var(--bg);
}

.sheet-bg-color-sidebar {
  --sheet-bg-color: var(--sidebar);
}

.sheet-bg-color-chrome {
  --sheet-bg-color: var(--chrome);
}

.sheet-bg-color-field {
  --sheet-bg-color: var(--field-fill);
}

.sheet-bg-color-primary-soft {
  --sheet-bg-color: var(--primary-soft);
}

.sheet-variant-solid {
  background: var(--color);
  color: var(--on-color);
}

.sheet-variant-solid:where([data-color='default']) {
  background: var(--sheet-bg-color);
  color: var(--text);
}

.sheet-variant-soft {
  background: var(--color-tint);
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
  border: 1px solid var(--color);
}

.sheet-variant-outline:where([data-color='default']) {
  border-color: var(--border-strong);
}

/* The ghost and plain variants paint nothing: a sheet is not interactive, so it has no state to show. */

.sheet-rounded-x-small {
  border-radius: var(--radius-xs);
}

.sheet-rounded-icon-x-small {
  border-radius: var(--radius-icon-xs);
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
