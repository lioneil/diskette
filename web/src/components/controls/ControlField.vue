<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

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
  <Sheet
    :color="props.variant === 'plain' ? 'transparent' : props.disabled ? 'surface-2' : 'bg'"
    :border="props.variant !== 'plain'"
    border-color="strong"
    :rounded="props.variant === 'plain' ? 'none' : 'control'"
    :class="[
      'control-field',
      {
        'control-field-invalid': props.invalid,
        'control-field-disabled': props.disabled,
        'control-field-plain': props.variant === 'plain',
      },
    ]"
  >
    <Flex align="center" gap="none" class="control-field-row">
      <Flex v-if="$slots.prepend" tag="span" align="center" gap="small" class="control-field-prepend"
        ><slot name="prepend"
      /></Flex>
      <slot />
      <Flex v-if="$slots.append" tag="span" align="center" gap="none" class="control-field-append"
        ><slot name="append"
      /></Flex>
    </Flex>
  </Sheet>
</template>

<style scoped>
.control-field {
  width: 100%;
  min-width: 0;
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}

.control-field:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.14);
}

.control-field.control-field-invalid {
  border-color: var(--error);
}

.control-field.control-field-invalid:focus-within {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--error) 18%, transparent);
}

.control-field.control-field-plain:focus-within {
  box-shadow: none;
}

.control-field-row {
  width: 100%;
  height: 100%;
  min-width: 0;
}

:where(.control-field-prepend),
:where(.control-field-append) {
  flex-shrink: 0;
}

.control-field-prepend > :slotted(svg) {
  font-size: 16px;
  color: var(--text-dim);
}
</style>
