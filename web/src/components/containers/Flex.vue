<script setup>
import { makeLayoutProps } from '@/props/makeLayoutProps.js';
import { makeWrapProps } from '@/props/makeWrapProps.js';

const props = defineProps({
  ...makeLayoutProps(),
  ...makeWrapProps(),
  /** The main axis. */
  direction: { type: /** @type {import('vue').PropType<'row' | 'column'>} */ (String), default: 'row' },
  /** How children line up on the cross axis. */
  align: {
    type: /** @type {import('vue').PropType<'start' | 'center' | 'end' | 'baseline' | 'stretch'>} */ (String),
    default: 'stretch',
  },
  /** How children spread along the main axis. */
  justify: {
    type: /** @type {import('vue').PropType<'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly'>} */ (
      String
    ),
    default: 'start',
  },
  /** Whether the container flows inline with surrounding content instead of filling the line. */
  inline: { type: Boolean, default: false },
});
</script>

<template>
  <component
    :is="props.tag"
    :class="[
      'flex',
      `flex-${props.direction}`,
      `flex-align-${props.align}`,
      `flex-justify-${props.justify}`,
      `flex-gap-${props.gap}`,
      { 'flex-wrap': props.wrap, 'flex-inline': props.inline },
    ]"
  >
    <slot />
  </component>
</template>

<style scoped>
:where(.flex) {
  display: flex;
}

:where(.flex-inline) {
  display: inline-flex;
}

:where(.flex-row) {
  flex-direction: row;
}

:where(.flex-column) {
  flex-direction: column;
}

:where(.flex-align-start) {
  align-items: flex-start;
}

:where(.flex-align-center) {
  align-items: center;
}

:where(.flex-align-end) {
  align-items: flex-end;
}

:where(.flex-align-baseline) {
  align-items: baseline;
}

:where(.flex-align-stretch) {
  align-items: stretch;
}

:where(.flex-justify-start) {
  justify-content: flex-start;
}

:where(.flex-justify-center) {
  justify-content: center;
}

:where(.flex-justify-end) {
  justify-content: flex-end;
}

:where(.flex-justify-space-between) {
  justify-content: space-between;
}

:where(.flex-justify-space-around) {
  justify-content: space-around;
}

:where(.flex-justify-space-evenly) {
  justify-content: space-evenly;
}

:where(.flex-wrap) {
  flex-wrap: wrap;
}

:where(.flex-gap-none) {
  gap: 0;
}

:where(.flex-gap-xx-small) {
  gap: var(--space-0-5);
}

:where(.flex-gap-x-small) {
  gap: var(--space-1);
}

:where(.flex-gap-small) {
  gap: var(--space-2);
}

:where(.flex-gap-default) {
  gap: var(--space-3);
}

:where(.flex-gap-large) {
  gap: var(--space-4);
}

:where(.flex-gap-x-large) {
  gap: var(--space-5);
}
</style>
