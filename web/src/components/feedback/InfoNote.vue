<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/** A small note with an info glyph. Attributes such as `role` pass to the paragraph. */
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'ghost' }),
});

const { variantClass } = useVariant(props, 'info-note');
</script>

<template>
  <Sheet :class="['info-note', variantClass]" :color="color" :variant="variant" rounded="control" tag="p">
    <Flex align="start" gap="small" tag="span">
      <IconInfo class="info-note-icon" size="small" />
      <Block tag="span"><slot /></Block>
    </Flex>
  </Sheet>
</template>

<style scoped>
.info-note {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: 1.45;
}

.info-note-icon {
  flex-shrink: 0;
  margin-top: 1px;
}

.info-note :slotted(code) {
  font-family: var(--font-mono);
  font-size: 0.95em;
  color: var(--text);
}

.info-note-variant-solid {
  padding: 6px 10px;
}

/* Inline code takes the note's text color on a filled note */
.info-note-variant-solid :slotted(code) {
  color: inherit;
}

.info-note-variant-soft {
  padding: 6px 10px;
  color: color-mix(in srgb, var(--color-label) 70%, var(--text));
}

.info-note-variant-outline {
  padding: 6px 10px;
  color: var(--color-label);
}

.info-note-variant-ghost {
  color: var(--color-label);
}

.info-note-variant-plain {
  color: var(--color);
}
</style>
