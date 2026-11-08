<script setup>
const props = defineProps({
  /** The element to render. */
  tag: { type: /** @type {import('vue').PropType<'ul' | 'ol'>} */ (String), default: 'ul' },
  /** The space between items, on the size scale. When unset the items flow as a plain list. */
  gap: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (
      String
    ),
    default: undefined,
  },
});
</script>

<template>
  <component :is="props.tag" :class="['list', { [`list-gap-${props.gap}`]: props.gap }]"><slot /></component>
</template>

<style scoped>
:where(.list) {
  list-style: none;
  margin: 0;
  padding: 0;
}

:where(.list-gap-none, .list-gap-x-small, .list-gap-small, .list-gap-default, .list-gap-large, .list-gap-x-large) {
  display: flex;
  flex-direction: column;
}

:where(.list-gap-none) {
  gap: 0;
}

:where(.list-gap-x-small) {
  gap: var(--space-1);
}

:where(.list-gap-small) {
  gap: var(--space-2);
}

:where(.list-gap-default) {
  gap: var(--space-3);
}

:where(.list-gap-large) {
  gap: var(--space-4);
}

:where(.list-gap-x-large) {
  gap: var(--space-5);
}
</style>
