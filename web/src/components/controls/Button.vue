<script setup>
/**
 * A Gesso button. It renders a router link when `to` is set, an anchor when `href` is set, and a button otherwise.
 *
 * @typedef {Object} Props
 * @property {string} [variant='ghost'] - `ghost`, `primary`, `outline`, `depressed`, `link` or `overlay`, or a
 *   contextual variant: `danger`, `secondary`, `success`, `warning` or `info`, quiet until hovered, or with `-solid`
 *   for a filled button. `bare` drops the button classes, for rows and menu items that style themselves.
 * @property {string} [size='sm'] - `xs`, `sm`, `lg` or `xl`.
 * @property {boolean} [iconOnly=false] - Squares the padding for a button that holds only an icon. Give it an
 *   `aria-label`.
 * @property {string|Object|null} [to=null] - A route location. The button renders as a `router-link`.
 * @property {string|null} [href=null] - A URL. The button renders as an anchor, unless `to` is set.
 */

/** @type {Props} */
const props = defineProps({
  variant: { type: String, default: 'ghost' },
  size: { type: String, default: 'sm' },
  iconOnly: { type: Boolean, default: false },
  to: { type: [String, Object], default: null },
  href: { type: String, default: null },
});
</script>

<template>
  <component
    :is="props.to ? 'router-link' : props.href ? 'a' : 'button'"
    :class="variant === 'bare' ? null : ['btn', variant, size, { 'icon-only': iconOnly }]"
    :to="props.to ?? undefined"
    :href="props.href ?? undefined"
    :type="props.to || props.href ? undefined : 'button'"
  >
    <slot />
  </component>
</template>
