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
  /** `x-small`, `small`, `default`, `large` or `x-large`. */
  size: {
    type: /** @type {import('vue').PropType<'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String),
    default: 'default',
  },
  /** Squares the padding for a button that holds only an icon. Give it an `aria-label`. */
  icon: { type: Boolean, default: false },
  /** A route location. The button renders as a `router-link`. */
  to: { type: [String, Object], default: null },
  /** A URL. The button renders as an anchor, unless `to` is set. */
  href: { type: String, default: null },
});

/** The Gesso class of each size; the default size has none. */
const sizeClasses = { 'x-small': 'xs', small: 'sm', default: null, large: 'lg', 'x-large': 'xl' };
</script>

<template>
  <component
    :is="props.to ? 'router-link' : props.href ? 'a' : 'button'"
    :class="variant === 'bare' ? null : ['btn', variant, sizeClasses[size], { 'icon-only': icon }]"
    :to="props.to ?? undefined"
    :href="props.href ?? undefined"
    :type="props.to || props.href ? undefined : 'button'"
  >
    <slot />
  </component>
</template>

<style scoped>
/* An icon in the button is 18px; a consumer sizes one of another size with a class of its own. */
:slotted(:where(svg)) {
  font-size: 18px;
}
</style>
