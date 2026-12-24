<script setup>
import { computed } from 'vue';
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeRoundedProps } from '@/props/makeRoundedProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';
/**
 * A Gesso button. It renders a router link when `to` is set, an anchor when `href` is set, and a button otherwise.
 */
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'ghost' }),
  ...makeRoundedProps({ rounded: undefined }),
  /** The native type of the button: `button`, `submit` or `reset`. A link renders no type. */
  type: {
    type: /** @type {import('vue').PropType<'button' | 'submit' | 'reset'>} */ (String),
    default: 'button',
    validator: (/** @type {string} */ v) => ['button', 'submit', 'reset'].includes(v),
  },
  /** Drops every button class, for rows and menu items that style themselves. The `data-color` attribute stays, so a parent such as FieldChip can still pass a color. */
  unstyled: { type: Boolean, default: false },
  /** Draws the pressed-in look of a segmented toggle, in place of the variant. */
  depressed: { type: Boolean, default: false },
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

const { variantClass, colorAttrs } = useVariant(props, 'button');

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
    :aria-pressed="props.active === undefined ? undefined : String(props.active)"
    :class="
      props.unstyled
        ? null
        : [
            'button',
            props.depressed ? 'button-depressed' : variantClass,
            sizeClasses[size],
            { 'button-icon': icon },
            props.rounded && `button-rounded-${props.rounded}`,
          ]
    "
    v-bind="{ ...colorAttrs, ...link }"
    :type="props.to || props.href ? undefined : props.type"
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
    box-shadow var(--dur-fast) var(--ease),
    opacity var(--dur-fast) var(--ease);
}
.button[hidden] {
  display: none;
}
.button:disabled,
.button[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}
.button:disabled {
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
  border-radius: var(--radius-icon-xs);
}
.button-icon.button-small {
  padding: 4px;
}
.button-icon.button-large {
  padding: 12px;
}
/* A set `rounded` wins over the radius of the size. */
.button.button-rounded-none {
  border-radius: 0;
}
.button.button-rounded-x-small {
  border-radius: var(--radius-xs);
}
.button.button-rounded-icon-x-small {
  border-radius: var(--radius-icon-xs);
}
.button.button-rounded-control {
  border-radius: var(--radius-control);
}
.button.button-rounded-small {
  border-radius: var(--radius-sm);
}
.button.button-rounded-button {
  border-radius: var(--radius-btn);
}
.button.button-rounded-float {
  border-radius: var(--radius-float);
}
.button.button-rounded-default {
  border-radius: var(--radius);
}
.button.button-rounded-dialog {
  border-radius: var(--radius-dialog);
}
.button.button-rounded-x-large {
  border-radius: var(--radius-xl);
}
.button.button-rounded-pill {
  border-radius: var(--radius-pill);
}
/* Pressed: an inner shadow and a tint one step past hover, on a layer of its own (::after is the tooltip's),
   so no variant's background or shadow can clear it. It shows the moment the button goes down and fades on release.
   It comes before the variants, so a variant that drops the tint wins the tie. */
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
.button:not([aria-disabled='true']):active,
.button:not([aria-disabled='true']):not([aria-busy='true']):active::before {
  transition-duration: 0s;
}
.button:not([aria-disabled='true']):not([aria-busy='true']):active::before {
  opacity: 1;
}
/* An active default button borrows the accent, as toggles do; solid has its own rule below */
.button[data-color='default'][aria-pressed='true']:not(.button-variant-solid) {
  --color: var(--accent);
  --color-label: var(--accent);
  --color-tint: var(--accent-soft);
  --color-tint-hover: var(--accent-soft);
}
/* Solid: the color as the fill, one brightness step on hover, and a colored solid holds the pressed shadow when active */
.button-variant-solid {
  background: var(--color);
  color: var(--on-color);
}
.button-variant-solid:not([aria-disabled='true']):hover {
  filter: var(--hover-filter);
}
.button-variant-solid:not([data-color='default'])[aria-pressed='true']::before {
  opacity: 1;
  background: none;
}
/* The default color is the white button: the surface as the fill, a gray border and the accent on hover */
.button-variant-solid[data-color='default'] {
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--text);
}
.button-variant-solid[data-color='default']:not([aria-disabled='true']):hover,
.button-variant-solid[data-color='default']:not([aria-disabled='true']):active,
.button-variant-solid[data-color='default'][aria-pressed='true'] {
  filter: none;
  border-color: var(--accent);
  background: var(--accent-soft);
}
.button-variant-solid[data-color='default'][aria-pressed='true'] {
  color: var(--accent);
}
.button-variant-solid[data-color='default'][aria-pressed='true']::before {
  background: none;
}
/* Soft: the tint as the fill, the stronger tint on hover, press and active, and the label pulled toward the text color
   so it keeps 4.5:1 on a banner of the same color */
.button-variant-soft {
  background: var(--color-tint);
  color: color-mix(in srgb, var(--color-label) 70%, var(--text));
}
.button-variant-soft:not([aria-disabled='true']):hover,
.button-variant-soft:not([aria-disabled='true']):active,
.button-variant-soft[aria-pressed='true'] {
  background: var(--color-tint-hover);
}
.button-variant-soft::before {
  background: none;
}
/* Outline: a colored border over the `--outline-fill` token, transparent in Light and Dark so it shows whatever is behind and white in the retro themes, and the tint on hover, press and active; a colored label takes the shadow alone when pressed */
.button-variant-outline {
  background: var(--outline-fill);
  border-color: var(--color);
  color: var(--color);
}
.button-variant-outline:not([aria-disabled='true']):hover,
.button-variant-outline:not([aria-disabled='true']):active,
.button-variant-outline[aria-pressed='true'] {
  background: var(--color-tint);
}
.button-variant-outline:not([data-color='default'])::before,
.button-variant-outline[aria-pressed='true']::before {
  background: none;
}
/* The default color draws a gray border and the accent on hover */
.button-variant-outline[data-color='default'] {
  border-color: var(--border-strong);
  color: var(--text);
}
.button-variant-outline[data-color='default']:not([aria-disabled='true']):hover,
.button-variant-outline[data-color='default']:not([aria-disabled='true']):active,
.button-variant-outline[data-color='default'][aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.button-variant-outline[data-color='default'][aria-pressed='true'] {
  color: var(--accent);
}
/* Ghost: no fill until hover, press or active brings the tint; a colored label takes the shadow alone when pressed */
.button-variant-ghost {
  color: var(--color-label);
}
.button-variant-ghost:not([aria-disabled='true']):hover,
.button-variant-ghost:not([aria-disabled='true']):active,
.button-variant-ghost[aria-pressed='true'] {
  background: var(--color-tint);
  color: var(--color);
}
.button-variant-ghost:not([data-color='default'])::before,
.button-variant-ghost[aria-pressed='true']::before {
  background: none;
}
/* Plain: the label at 62% and full on hover, focus, press and active, with no box and no press layer */
.button-variant-plain {
  color: var(--color);
  opacity: 0.62;
}
.button-variant-plain:not([aria-disabled='true']):hover,
.button-variant-plain:focus-visible,
.button-variant-plain:not([aria-disabled='true']):active,
.button-variant-plain[aria-pressed='true'] {
  opacity: 1;
}
.button-variant-plain::before {
  display: none;
}
.button-variant-plain:disabled,
.button-variant-plain[aria-disabled='true'] {
  opacity: 0.28;
}
/* Depressed: a segmented toggle's look, outside the variant set. Quiet until hovered, and a pressed one is sunk in with the accent label */
.button-depressed:not([aria-pressed='true']):not([aria-disabled='true']):hover,
.button-depressed:not([aria-pressed='true']):not([aria-disabled='true']):active {
  background: var(--hover);
  color: var(--text);
}
.button-depressed:not([aria-pressed='true']):not([aria-disabled='true']):hover {
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
}
.button-depressed[aria-pressed='true'] {
  background: var(--hover);
  color: var(--accent);
  border-color: var(--border-strong);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.28);
}
.button-depressed[aria-pressed='true']::before {
  background: none;
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.4);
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
