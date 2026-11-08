<script setup>
const props = defineProps({
  /** The element to render, such as `section`, `nav` or `aside`. */
  tag: { type: String, default: 'div' },
  /** The background the sheet paints. */
  color: {
    type: /** @type {import('vue').PropType<'surface' | 'surface-2' | 'bg' | 'primary' | 'secondary' | 'transparent' | 'sidebar' | 'info' | 'success' | 'warning' | 'error' | 'info-soft' | 'success-soft' | 'warning-soft' | 'error-soft'>} */ (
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

const sides = { t: 'top', b: 'bottom', s: 'start', e: 'end' };
</script>

<template>
  <component
    :is="props.tag"
    :class="[
      'sheet',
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

.sheet-color-info {
  background: var(--info-soft);
}

.sheet-color-success {
  background: var(--success-soft);
}

.sheet-color-warning {
  background: var(--warning-soft);
}

.sheet-color-error {
  background: var(--error-soft);
}

.sheet-color-info-soft {
  background: color-mix(in srgb, var(--info) 14%, transparent);
}

.sheet-color-success-soft {
  background: color-mix(in srgb, var(--success) 14%, transparent);
}

.sheet-color-warning-soft {
  background: color-mix(in srgb, var(--warning) 14%, transparent);
}

.sheet-color-error-soft {
  background: color-mix(in srgb, var(--error) 14%, transparent);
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
