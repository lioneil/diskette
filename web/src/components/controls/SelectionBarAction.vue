<script setup>
import Button from '@/components/controls/Button.vue';
import Block from '@/components/containers/Block.vue';
import { useEnabledClick } from '@/composables/useEnabledClick.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * A ghost, small button for the selection bar. It names itself with `text`, which also shows beside the icon, and a
 * disabled one keeps its focus and its tooltip. Other attributes such as `aria-haspopup`, `aria-expanded` and `title`
 * pass to the `Button`. Slots: `icon`, before the text, and `trailing`, after it, hidden below 640 px.
 */
const props = defineProps({
  ...makeColorProps(),
  ...makeDisabledProps(),
  /** The visible text the component draws, and the accessible name and default tooltip of the button. */
  text: { type: String, default: '' },
  /** Hides the text at every width, so the button shows its icon alone. */
  iconOnly: { type: Boolean, default: false },
});

/**
 * @type {{ (e: 'click', event: MouseEvent): void }}
 */
const emit = defineEmits(['click']);

const { onClick } = useEnabledClick(
  () => props.disabled,
  (event) => emit('click', event),
);
</script>

<template>
  <Button
    variant="ghost"
    size="small"
    :color="props.color"
    :aria-label="props.text"
    :title="props.text"
    :aria-disabled="props.disabled || undefined"
    :class="['selection-bar-action', { 'selection-bar-action-icon-only': props.iconOnly }]"
    @click="onClick"
  >
    <slot name="icon" />
    <Block v-if="!props.iconOnly" tag="span" class="selection-bar-action-text">{{ props.text }}</Block>
    <Block v-if="$slots.trailing" tag="span" class="selection-bar-action-trailing"><slot name="trailing" /></Block>
  </Button>
</template>

<style scoped>
/* Two of this component's own classes outrank the Button's single size class, which sets the padding */
.selection-bar-action.selection-bar-action-icon-only {
  padding: 7px;
}

@media (max-width: 640px) {
  .selection-bar-action-text,
  .selection-bar-action-trailing {
    display: none;
  }

  .selection-bar-action:not(.selection-bar-action-icon-only) {
    padding: 7px 9px;
  }
}
</style>
