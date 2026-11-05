<script setup>
import Flex from '@/components/containers/Flex.vue';

/**
 * A centered block that says a view has nothing in it: an optional icon, a title, a line of text, an `art` slot for an
 * illustration and an `actions` slot for the buttons that fill the view.
 */
const props = defineProps({
  /** The heading, drawn in the serif face. */
  title: { type: String, default: '' },
  /** The line under the heading; the default slot replaces it when the text needs markup. */
  text: { type: String, default: '' },
  /** An icon component drawn in an accent circle above the heading. */
  icon: { type: /** @type {import('vue').PropType<import('vue').Component>} */ (Object), default: undefined },
});
</script>

<template>
  <Flex direction="column" align="center" justify="center" gap="small" class="empty-state">
    <Flex v-if="props.icon" align="center" justify="center" class="empty-state-icon">
      <component :is="props.icon" />
    </Flex>
    <slot name="art" />
    <p v-if="props.title" class="empty-state-title">{{ props.title }}</p>
    <p v-if="props.text || $slots.default" class="empty-state-text">
      <slot>{{ props.text }}</slot>
    </p>
    <Flex v-if="$slots.actions" wrap align="center" justify="center" gap="small" class="empty-state-actions">
      <slot name="actions" />
    </Flex>
  </Flex>
</template>

<style scoped>
.empty-state {
  padding: 36px 20px;
  text-align: center;
  color: var(--text-dim);
}

.empty-state-icon {
  width: 52px;
  height: 52px;
  margin-bottom: 8px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
}

.empty-state-icon :deep(svg) {
  width: 24px;
  height: 24px;
}

.empty-state-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title);
  line-height: 1.2;
  color: var(--heading);
}

.empty-state-text {
  max-width: 42ch;
  margin: 0;
  font-size: var(--fs-ui);
}

.empty-state-actions {
  margin-top: 12px;
}
</style>
