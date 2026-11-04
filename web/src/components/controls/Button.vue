<script setup>
/**
 * A Gesso button. It renders a router link when `to` is set, an anchor when `href` is set, and a button otherwise.
 */
const props = defineProps({
  /**
   * `ghost`, `primary`, `outline`, `depressed`, `link` or `overlay`, or a contextual variant: `danger`, `secondary`,
   * `success`, `warning` or `info`, quiet until hovered, or with `-solid` for a filled button. `bare` drops the button
   * classes, for rows and menu items that style themselves.
   */
  variant: { type: String, default: 'ghost' },
  /** `xs`, `sm`, `lg` or `xl`. */
  size: { type: String, default: 'sm' },
  /** Squares the padding for a button that holds only an icon. Give it an `aria-label`. */
  iconOnly: { type: Boolean, default: false },
  /** A route location. The button renders as a `router-link`. */
  to: { type: [String, Object], default: null },
  /** A URL. The button renders as an anchor, unless `to` is set. */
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
