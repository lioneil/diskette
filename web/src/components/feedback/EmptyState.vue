<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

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
  <Flex align="center" class="empty-state" direction="column" gap="small" justify="center">
    <Sheet v-if="props.icon" class="empty-state-icon" color="primary" rounded="pill" variant="soft">
      <Flex align="center" class="empty-state-icon-inner" justify="center">
        <component :is="props.icon" />
      </Flex>
    </Sheet>
    <slot name="art" />
    <p v-if="props.title" class="empty-state-title">{{ props.title }}</p>
    <p v-if="props.text || $slots.default" class="empty-state-text">
      <slot>{{ props.text }}</slot>
    </p>
    <Flex v-if="$slots.actions" align="center" class="empty-state-actions" gap="small" justify="center" wrap>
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
}

.empty-state-icon-inner {
  width: 100%;
  height: 100%;
  color: var(--accent);
}

.empty-state-icon-inner :deep(svg) {
  font-size: 24px;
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
