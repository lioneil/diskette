<script setup>
import Flex from '@/components/containers/Flex.vue';

/** A short line that says a list or a panel has nothing in it. The `icon` slot draws a glyph before the text. */
const props = defineProps({
  /** `inline` sits left aligned in the flow and `centered` centers the text in a padded box. */
  variant: { type: /** @type {import('vue').PropType<'inline' | 'centered'>} */ (String), default: 'inline' },
  /** Draws a dashed border around the message. */
  bordered: { type: Boolean, default: false },
});
</script>

<template>
  <p :class="['empty-message', `empty-message-${props.variant}`, { 'empty-message-bordered': props.bordered }]">
    <Flex v-if="$slots.icon" tag="span" inline align="center" gap="small">
      <slot name="icon" />
      <slot />
    </Flex>
    <slot v-else />
  </p>
</template>

<style scoped>
.empty-message {
  margin: 0;
  font-size: var(--fs-sm);
  font-style: normal;
  line-height: 1.45;
  color: var(--text-dim);
}

.empty-message-centered {
  padding: 20px 12px;
  text-align: center;
}

.empty-message-bordered {
  border: 1.5px dashed var(--border-strong);
  border-radius: var(--radius-sm);
}
</style>
