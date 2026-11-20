<script setup>
import { useTemplateRef } from 'vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import Button from './Button.vue';
import ControlField from './ControlField.vue';
import Kbd from '@/components/display/Kbd.vue';
import { useSearchInput } from '@/composables/useSearchInput.js';
import { useSearchShortcut } from '@/composables/useSearchShortcut.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/**
 * A search field. It binds "/" to itself unless `shortcut` is off, as the palette and the search header do; the
 * palette passes its own icons through the prepend slot. The class and style go to the root, and other attributes go
 * to the input.
 */
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: { default: 'outline' } }),
  /** The input's accessible name. */
  label: { type: String, required: true },
  /** Text shown while the input is empty. */
  placeholder: { type: String, default: '' },
  /** Whether the field is disabled. */
  disabled: { type: Boolean, default: false },
  /** Focus the field when it mounts, with the caret at the end of its text. */
  autofocus: { type: Boolean, default: false },
  /** Binds "/" to the field and shows it as a hint while the field is empty. */
  shortcut: { type: Boolean, default: true },
  /** Shows a clear button in place of the "/" hint while the field holds text, and lets Escape clear it. */
  clearable: { type: Boolean, default: false },
  /** Shows the clear button whenever the field shows, empty or not, in place of the "/" hint. */
  persistentClear: { type: Boolean, default: false },
  /** The field's size: `small` for toolbars, `large` for the palette and the search header. */
  size: { type: /** @type {import('vue').PropType<'small' | 'large'>} */ (String), default: 'small' },
});
/**
 * @type {{ (e: 'click:clear'): void }}
 */
const emit = defineEmits(['click:clear']);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });

const { variantClass } = useVariant(props, 'search-input');
const { rootAttrs, elementAttrs } = useSplitAttrs();
const input = useTemplateRef('input');
useSearchShortcut(input, () => props.shortcut);
const { press, onKeydown } = useSearchInput(
  model,
  input,
  () => props.clearable,
  () => emit('click:clear'),
);
</script>

<template>
  <ControlField
    v-bind="rootAttrs"
    :class="[
      'search-input',
      `search-input-size-${props.size}`,
      variantClass,
      { 'search-input-disabled': props.disabled },
    ]"
    :disabled="props.disabled"
    :color="props.color"
    :variant="props.variant"
  >
    <template #prepend
      ><slot name="prepend"><IconSearch class="search-input-icon" /></slot
    ></template>
    <input
      ref="input"
      v-model="model"
      v-autofocus="props.autofocus"
      class="search-input-field"
      :placeholder="props.placeholder"
      :aria-label="props.label"
      :disabled="props.disabled"
      autocomplete="off"
      v-bind="elementAttrs"
      @keydown="onKeydown"
    />
    <template v-if="(props.clearable && (model || props.persistentClear)) || props.shortcut" #append>
      <Button
        v-if="props.clearable && (model || props.persistentClear)"
        icon
        size="x-small"
        class="search-input-clear"
        title="Clear search"
        aria-label="Clear search"
        :disabled="props.disabled"
        @mousedown.prevent
        @click="press"
      >
        <IconX v-if="props.size === 'large'" />
        <IconX v-else size="small" />
      </Button>
      <Kbd v-else class="search-input-shortcut" aria-hidden="true">/</Kbd>
    </template>
  </ControlField>
</template>

<style scoped>
.search-input-size-small {
  padding-inline: 8px;
  font-size: 13px;
}

.search-input-size-small .search-input-field {
  padding-block: 5px;
  padding-inline: 0;
}

.search-input-size-large {
  padding-inline: 11px;
  font-size: var(--fs-base);
}

.search-input-size-large .search-input-field {
  padding-block: 4px;
  padding-inline: 0;
}

/* The large field draws its own magnifier at the icon Button's 18px, which the field's 16px prepend size would shrink. */
.search-input-size-large .search-input-icon.search-input-icon {
  font-size: 18px;
}

.search-input-variant-plain {
  padding: 0;
}

.search-input-variant-outline:not(.search-input-disabled) {
  background: var(--surface);
}

.search-input-field {
  flex: 1;
  align-self: stretch;
  min-width: 0;
  margin-left: var(--space-2);
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  outline: none;
}

.search-input-field::placeholder {
  color: var(--control-field-dim);
}

.search-input-field:disabled {
  color: var(--text-dim);
  cursor: not-allowed;
}

.search-input-shortcut {
  margin-left: var(--space-2);
  height: 18px;
  min-width: 18px;
  padding: 0 5px;
  font-size: 11px;
  color: var(--control-field-dim);
}

/* The clear button takes the "/" hint's slot, the same 18px square, so the field keeps its width as text comes and goes. */
.search-input .search-input-clear.search-input-clear {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  margin-left: var(--space-2);
  padding: 0;
  border-radius: var(--radius-xs);
}

/* At the large size the clear button is the icon Button's own size. */
.search-input-size-large .search-input-clear.search-input-clear {
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: var(--radius-sm);
}

@media (max-width: 760px) {
  .search-input-shortcut {
    display: none;
  }

  /* A finger needs more than 18px to hit. */
  .search-input .search-input-clear.search-input-clear {
    width: 28px;
    height: 28px;
    margin-right: -5px;
    margin-left: var(--space-2);
  }

  .search-input-size-large .search-input-clear.search-input-clear {
    width: 36px;
    height: 36px;
    margin-right: 0;
  }

  /* 16px stops phones from zooming into a focused field */
  .search-input-field {
    font-size: 16px;
  }
}

/* An icon Button is 40px at 640px and narrower, so the large clear button is too. */
@media (max-width: 640px) {
  .search-input-size-large .search-input-clear.search-input-clear {
    width: 40px;
    height: 40px;
    margin-right: 0;
  }
}
</style>
