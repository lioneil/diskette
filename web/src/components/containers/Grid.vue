<script setup>
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

const props = defineProps({
  ...makeLayoutProps(),
  /** The number of equal columns, from 1 to 12. */
  columns: {
    type: /** @type {import('vue').PropType<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12>} */ (Number),
    default: 1,
  },
  /** A `grid-template-columns` value that replaces the equal columns, such as `auto 1fr`. */
  template: { type: String, default: '' },
  /** A `grid-template-columns` value that replaces the columns at phone width. */
  phoneTemplate: { type: String, default: '' },
});
</script>

<template>
  <component
    :is="props.tag"
    :class="[
      'grid',
      `grid-columns-${props.columns}`,
      `grid-gap-${props.gap}`,
      { 'grid-template': props.template, 'grid-phone-template': props.phoneTemplate },
    ]"
    :style="{
      '--grid-template': props.template || undefined,
      '--grid-phone-template': props.phoneTemplate || undefined,
    }"
  >
    <slot />
  </component>
</template>

<style scoped>
:where(.grid) {
  display: grid;
}

:where(.grid-columns-1) {
  grid-template-columns: repeat(1, minmax(0, 1fr));
}

:where(.grid-columns-2) {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:where(.grid-columns-3) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

:where(.grid-columns-4) {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

:where(.grid-columns-5) {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

:where(.grid-columns-6) {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

:where(.grid-columns-7) {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

:where(.grid-columns-8) {
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

:where(.grid-columns-9) {
  grid-template-columns: repeat(9, minmax(0, 1fr));
}

:where(.grid-columns-10) {
  grid-template-columns: repeat(10, minmax(0, 1fr));
}

:where(.grid-columns-11) {
  grid-template-columns: repeat(11, minmax(0, 1fr));
}

:where(.grid-columns-12) {
  grid-template-columns: repeat(12, minmax(0, 1fr));
}

:where(.grid-template) {
  grid-template-columns: var(--grid-template);
}

:where(.grid-gap-none) {
  gap: 0;
}

:where(.grid-gap-xx-small) {
  gap: var(--space-0-5);
}

:where(.grid-gap-x-small) {
  gap: var(--space-1);
}

:where(.grid-gap-small) {
  gap: var(--space-2);
}

:where(.grid-gap-default) {
  gap: var(--space-3);
}

:where(.grid-gap-large) {
  gap: var(--space-4);
}

:where(.grid-gap-x-large) {
  gap: var(--space-5);
}

@media (max-width: 760px) {
  :where(.grid-phone-template) {
    grid-template-columns: var(--grid-phone-template);
  }
}
</style>
