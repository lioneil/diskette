<script setup>
// A Gesso button. variant ghost, outline, depressed, link or primary; bare drops the button classes for
// rows and menu items that style themselves. to renders a router link and href an anchor.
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
