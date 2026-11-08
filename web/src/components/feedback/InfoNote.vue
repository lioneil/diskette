<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/** A small note with an info glyph. Attributes such as `role` pass to the paragraph. */
const props = defineProps(
  makeTypeProps(
    makeVariantProps({
      /** The color of the text: `info` or `warning`. With no type the text is the dim text color. */
      type: { type: /** @type {import('vue').PropType<'info' | 'warning' | null>} */ (String), default: null },
      /** `ghost`: the text and icon with no fill and no border. */
      variant: { type: /** @type {import('vue').PropType<'ghost'>} */ (String), default: 'ghost' },
    }),
  ),
);
</script>

<template>
  <Flex
    tag="p"
    align="start"
    gap="small"
    :class="['info-note', `info-note-${props.variant}`, { [`info-note-${props.type}`]: props.type }]"
  >
    <IconInfo size="small" class="info-note-icon" />
    <Block tag="span"><slot /></Block>
  </Flex>
</template>

<style scoped>
.info-note {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: 1.45;
  color: var(--text-dim);
}

.info-note-info {
  color: var(--info);
}

.info-note-warning {
  color: var(--warning);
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
</style>
