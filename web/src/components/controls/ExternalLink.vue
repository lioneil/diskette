<script setup>
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';

/**
 * A link that opens its address in a new tab. A screen reader hears that it opens in a new tab after the link's text,
 * and `icon` ends the link with the external link icon.
 */
const props = defineProps({
  /** The address the link opens in a new tab. */
  href: { type: String, required: true },
  /** Whether the link ends with the external link icon. */
  icon: { type: Boolean, default: false },
});
</script>

<template>
  <Flex :href="props.href" align="center" gap="x-small" inline rel="noopener" tag="a" target="_blank">
    <slot /><VisuallyHidden> (opens in a new tab)</VisuallyHidden>
    <IconExternalLink v-if="props.icon" size="default" />
  </Flex>
</template>
