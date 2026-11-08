<script setup>
import { computed } from 'vue';
/**
 * A Gesso button. It renders a router link when `to` is set, an anchor when `href` is set, and a button otherwise.
 */
const props = defineProps({
  /**
   * `ghost`, `primary`, `outline`, `depressed`, `link` or `overlay`, or a contextual variant: `danger`, `secondary`,
   * `success`, `warning` or `info`, quiet until hovered, with `-solid` for a filled button, or with `-soft` for a button on a 14% tint of its color, which reads on a colored banner.
   * `bare` drops the button classes, for rows and menu items that style themselves.
   */
  variant: { type: String, default: 'ghost' },
  /** `x-small`, `small`, `default`, `large` or `x-large`. */
  size: {
    type: /** @type {import('vue').PropType<'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String),
    default: 'default',
  },
  /** Squares the padding for a button that holds only an icon. Give it an `aria-label`. */
  icon: { type: Boolean, default: false },
  /** Pressed state. When given, true or false, the button carries `aria-pressed` with that value, for a toggle. */
  active: { type: Boolean, default: undefined },
  /** A route location. The button renders as a `router-link`. */
  to: { type: [String, Object], default: null },
  /** A URL. The button renders as an anchor, unless `to` is set. */
  href: { type: String, default: null },
});

/** The one address attribute the root takes: a router link computes its own `href`. */
const link = computed(() => (props.to && { to: props.to }) || (props.href && { href: props.href }) || {});

/** The Gesso class of each size; the default size has none. */
const sizeClasses = {
  'x-small': 'button-x-small',
  small: 'button-small',
  default: null,
  large: 'button-large',
  'x-large': 'button-x-large',
};
</script>

<template>
  <component
    :is="props.to ? 'router-link' : props.href ? 'a' : 'button'"
    :class="variant === 'bare' ? null : ['button', `button-${variant}`, sizeClasses[size], { 'button-icon': icon }]"
    v-bind="link"
    :aria-pressed="props.active === undefined ? undefined : String(props.active)"
    :type="props.to || props.href ? undefined : 'button'"
  >
    <slot />
  </component>
</template>

<style scoped>
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid transparent;
  border-radius: var(--radius-btn);
  font: inherit;
  font-size: var(--fs-ui);
  font-weight: 600;
  line-height: 1;
  padding: 9px 16px;
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  background: transparent;
  color: var(--text-dim);
  transition:
    background var(--dur-slow) var(--ease),
    border-color var(--dur-slow) var(--ease),
    color var(--dur-slow) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}
.button[hidden] {
  display: none;
}
.button:disabled,
.button[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
  pointer-events: none;
}
.button-x-small {
  font-size: 12px;
  padding: 4px 8px;
}
.button-small {
  font-size: 13px;
  padding: 7px 12px;
}
.button-large {
  font-size: var(--fs-base);
  padding: 11px 18px;
}
.button-x-large {
  font-size: 16px;
  padding: 14px 20px;
  border-radius: 12px;
}
.button-icon {
  padding: 8px;
  border-radius: var(--radius-sm);
}
.button-icon.button-x-small {
  padding: 2px;
  border-radius: 7px;
}
.button-icon.button-small {
  padding: 4px;
}
.button-icon.button-large {
  padding: 12px;
}
.button-ghost:hover {
  background: var(--hover);
  color: var(--text);
}
.button-ghost[aria-pressed='true'] {
  background: var(--accent-soft);
  color: var(--accent);
}
.button-primary {
  background: var(--accent);
  color: var(--on-accent);
}
.button-primary:hover {
  background: var(--accent-hover);
}
.button-outline {
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--text);
}
.button-outline:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.button-outline[aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}
.button-danger:hover {
  background: var(--error-soft);
  color: var(--error);
}
.button-danger-solid {
  background: var(--error);
  color: var(--on-accent);
}
.button-danger-solid:hover {
  filter: var(--hover-filter);
}
/* Contextual: quiet until hovered like danger, or solid for the action a status message asks for */
.button-secondary:hover,
.button-secondary:active {
  background: var(--secondary-soft);
  color: var(--secondary);
}
.button-success:hover,
.button-success:active {
  background: var(--success-soft);
  color: var(--success);
}
.button-warning:hover,
.button-warning:active {
  background: var(--warning-soft);
  color: var(--warning);
}
.button-info:hover,
.button-info:active {
  background: var(--info-soft);
  color: var(--info);
}
.button-secondary-solid {
  background: var(--secondary);
  color: var(--on-accent);
}
.button-success-solid {
  background: var(--success);
  color: var(--on-accent);
}
.button-warning-solid {
  background: var(--warning);
  color: var(--on-accent);
}
.button-info-solid {
  background: var(--info);
  color: var(--on-accent);
}
.button-secondary-solid:hover,
.button-success-solid:hover,
.button-warning-solid:hover,
.button-info-solid:hover {
  filter: var(--hover-filter);
}
/* Soft: the color's tint as the fill, one step stronger on hover, and the color pulled toward the text color for the
   label, so it keeps 4.5:1 on a banner of the same color */
.button-danger-soft {
  --button-soft: var(--error);
  --button-soft-tint: var(--error-tint);
  --button-soft-tint-hover: var(--error-tint-hover);
}
.button-secondary-soft {
  --button-soft: var(--secondary);
  --button-soft-tint: var(--secondary-tint);
  --button-soft-tint-hover: var(--secondary-tint-hover);
}
.button-success-soft {
  --button-soft: var(--success);
  --button-soft-tint: var(--success-tint);
  --button-soft-tint-hover: var(--success-tint-hover);
}
.button-warning-soft {
  --button-soft: var(--warning);
  --button-soft-tint: var(--warning-tint);
  --button-soft-tint-hover: var(--warning-tint-hover);
}
.button-info-soft {
  --button-soft: var(--info);
  --button-soft-tint: var(--info-tint);
  --button-soft-tint-hover: var(--info-tint-hover);
}
.button-danger-soft,
.button-secondary-soft,
.button-success-soft,
.button-warning-soft,
.button-info-soft {
  border-color: transparent;
  background: var(--button-soft-tint);
  color: color-mix(in srgb, var(--button-soft) 70%, var(--text));
}
.button-danger-soft:hover,
.button-secondary-soft:hover,
.button-success-soft:hover,
.button-warning-soft:hover,
.button-info-soft:hover,
.button-danger-soft:active,
.button-secondary-soft:active,
.button-success-soft:active,
.button-warning-soft:active,
.button-info-soft:active {
  background-color: var(--button-soft-tint-hover);
}
.button-overlay {
  background: var(--overlay-pill);
  color: var(--overlay-ink);
}
.button-overlay:hover {
  background: var(--overlay-pill-hover);
}
.button-link {
  color: var(--accent);
  justify-content: flex-start;
  font-weight: 500;
  padding: 5px 0;
  border-radius: var(--radius-xs);
}
.button-link:hover {
  text-decoration: underline;
  filter: brightness(1.12);
}
.button-depressed:not([aria-pressed='true']):hover {
  background: var(--hover);
  color: var(--text);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
}
.button-depressed[aria-pressed='true'] {
  background: var(--hover);
  color: var(--accent);
  border-color: var(--border-strong);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.28);
}
/* Pressed: an inner shadow and a tint one step past hover, on a layer of its own (::after is the tooltip's),
   so no variant's background or shadow can clear it. It shows the moment the button goes down and fades on release. */
.button {
  position: relative;
}
.button::before {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  pointer-events: none;
  background: var(--press);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.28);
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease);
}
.button:active,
.button:not(.button-link):not([aria-busy='true']):active::before {
  transition-duration: 0s;
}
.button:not(.button-link):not([aria-busy='true']):active::before {
  opacity: 1;
}
/* A coloured label on a pale fill only just clears 4.5:1, and the overlay pill has its own press fill, so these take the shadow alone */
.button-danger::before,
.button-secondary::before,
.button-success::before,
.button-warning::before,
.button-info::before,
.button-danger-soft::before,
.button-secondary-soft::before,
.button-success-soft::before,
.button-warning-soft::before,
.button-info-soft::before,
.button[aria-pressed='true']::before,
.button-overlay::before {
  background: none;
}
.button-depressed[aria-pressed='true']::before {
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.4);
}
/* Touch has no hover, so the quiet variants take their hover fill while pressed */
.button-ghost:not([aria-pressed='true']):active,
.button-depressed:not([aria-pressed='true']):active {
  background-color: var(--hover);
  color: var(--text);
}
.button-outline:active {
  border-color: var(--accent);
  background-color: var(--accent-soft);
}
.button-danger:active {
  background-color: var(--error-soft);
  color: var(--error);
}
.button-overlay:active {
  background-color: var(--overlay-pill-press);
}
.button-link:active {
  text-decoration: underline;
  opacity: 0.7;
}
@media (max-width: 640px) {
  .button-icon:not(.button-x-small) {
    min-width: 40px;
    min-height: 40px;
  }
}
/* An icon in the button is 18px; a caller sizes another icon with the icon's size attribute. */
:slotted(:where(svg)) {
  font-size: 18px;
}
</style>
