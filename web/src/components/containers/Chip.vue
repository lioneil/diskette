<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import IconX from '@/components/icons/IconX.vue';

/** A small tinted pill, such as a label. With `closable` it draws a button that removes it. */
const props = defineProps({
  /** The tint: `secondary`, `editor`, `bug`, `models`, `ux` or `infra`. */
  color: {
    type: /** @type {import('vue').PropType<'secondary' | 'editor' | 'bug' | 'models' | 'ux' | 'infra'>} */ (String),
    default: 'secondary',
  },
  /** `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
  /** Draws a close button inside the chip. */
  closable: { type: Boolean, default: false },
  /** The accessible name of the close button. */
  closeLabel: { type: String, default: 'Remove' },
});

/**
 * `click:close` is sent with the click when the close button is pressed.
 *
 * @type {{ (event: 'click:close', value: MouseEvent): void }}
 */
const emit = defineEmits(['click:close']);

/**
 * The Sheet color of the neutral tints, and the Sheet type of the contextual ones.
 *
 * @type {Record<string, { color?: 'primary-soft' | 'secondary-soft', type?: 'info' | 'success' | 'warning' | 'error', variant?: 'soft' }>}
 */
const sheetPaints = {
  secondary: { color: 'secondary-soft' },
  editor: { color: 'primary-soft' },
  bug: { type: 'error', variant: 'soft' },
  models: { type: 'success', variant: 'soft' },
  ux: { type: 'info', variant: 'soft' },
  infra: { type: 'warning', variant: 'soft' },
};
</script>

<template>
  <Sheet
    tag="span"
    :color="sheetPaints[props.color].color"
    :type="sheetPaints[props.color].type"
    :variant="sheetPaints[props.color].variant"
    rounded="x-small"
    :class="['chip', `chip-${props.color}`, `chip-${props.size}`, { 'chip-closable': props.closable }]"
  >
    <Flex tag="span" inline align="center" gap="none">
      <slot />
      <Button
        v-if="props.closable"
        unstyled
        class="chip-close"
        :aria-label="props.closeLabel"
        @click="emit('click:close', $event)"
      >
        <Flex tag="span" align="center" justify="center" class="chip-close-icon"><IconX size="x-small" /></Flex>
      </Button>
    </Flex>
  </Sheet>
</template>

<style scoped>
.chip {
  display: inline-flex;
  padding: 0 7px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.chip-default {
  height: 22px;
}

.chip-small {
  height: 20px;
}

.chip-closable {
  padding-right: 2px;
}

.chip-secondary {
  color: var(--secondary);
}

.chip-editor {
  color: var(--primary);
}

.chip-bug {
  color: var(--error);
}

.chip-models {
  color: var(--success);
}

.chip-ux {
  color: var(--info);
}

.chip-infra {
  color: var(--warning);
}

.chip-close {
  width: 18px;
  height: 18px;
  margin-left: 2px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
}

.chip-close-icon {
  width: 100%;
  height: 100%;
}

.chip-close:hover,
.chip-close:focus-visible {
  opacity: 1;
  background: color-mix(in srgb, currentColor 16%, transparent);
}
</style>
