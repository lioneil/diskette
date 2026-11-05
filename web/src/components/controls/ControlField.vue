<script setup>
import Flex from '@/components/containers/Flex.vue';

const props = defineProps({
  /** Whether the control is invalid. */
  invalid: { type: Boolean, default: false },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
  /** The look of the box: `outlined` draws the border, `plain` leaves the control bare. */
  variant: { type: /** @type {import('vue').PropType<'outlined' | 'plain'>} */ (String), default: 'outlined' },
});
</script>

<template>
  <Flex
    :class="[
      'control-field',
      { invalid: props.invalid, disabled: props.disabled, 'control-field-plain': props.variant === 'plain' },
    ]"
  >
    <Flex v-if="$slots.prepend" tag="span" class="control-field-prepend"><slot name="prepend" /></Flex>
    <slot />
    <Flex v-if="$slots.append" tag="span" class="control-field-append"><slot name="append" /></Flex>
  </Flex>
</template>

<style scoped>
:where(.control-field) {
  align-items: center;
  width: 100%;
  min-width: 0;
  background: var(--bg);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}

:where(.control-field:focus-within) {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.14);
}

:where(.control-field.invalid) {
  border-color: var(--error);
}

:where(.control-field.invalid:focus-within) {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--error) 18%, transparent);
}

:where(.control-field.disabled) {
  background: var(--surface-2);
}

:where(.control-field-plain),
:where(.control-field-plain:focus-within) {
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

:where(.control-field-prepend),
:where(.control-field-append) {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

:where(.control-field-prepend) {
  gap: var(--space-2);
}

.control-field-prepend :slotted(svg) {
  width: 16px;
  height: 16px;
  color: var(--text-dim);
}
</style>
