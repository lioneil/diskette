<script setup>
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
</script>

<template>
  <span :class="['chip', `chip-${props.color}`, `chip-${props.size}`, { 'chip-closable': props.closable }]">
    <slot />
    <button
      v-if="props.closable"
      type="button"
      class="chip-close"
      :aria-label="props.closeLabel"
      @click="emit('click:close', $event)"
    >
      <IconX class="chip-close-icon" />
    </button>
  </span>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  padding: 0 7px;
  border-radius: 5px;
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
  gap: 2px;
  padding-right: 2px;
}

.chip-secondary {
  background: var(--secondary-soft);
  color: var(--secondary);
}

.chip-editor {
  background: var(--primary-soft);
  color: var(--primary);
}

.chip-bug {
  background: var(--error-soft);
  color: var(--error);
}

.chip-models {
  background: var(--success-soft);
  color: var(--success);
}

.chip-ux {
  background: var(--info-soft);
  color: var(--info);
}

.chip-infra {
  background: var(--warning-soft);
  color: var(--warning);
}

.chip-close {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
}

.chip-close:hover,
.chip-close:focus-visible {
  opacity: 1;
  background: color-mix(in srgb, currentColor 16%, transparent);
}

.chip-close-icon {
  width: 12px;
  height: 12px;
}
</style>
