<script setup>
import { computed } from 'vue';
import Button from '@/components/controls/Button.vue';
import Block from '@/components/containers/Block.vue';
import { useEnabledClick } from '@/composables/useEnabledClick.js';
import { useSelectionBarCompact } from '@/composables/useSelectionBarCompact.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * A ghost, small button for the selection bar. It names itself with `text`, which also shows beside the icon, and a
 * disabled one keeps its focus and its tooltip. Other attributes such as `aria-haspopup`, `aria-expanded` and `title`
 * pass to the `Button`. Slots: `icon`, before the text, and `trailing`, after it, hidden while the bar's labels are
 * hidden.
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

const isCompact = useSelectionBarCompact();
const isIconOnly = computed(() => props.iconOnly || isCompact.value);

const { onClick } = useEnabledClick(
  () => props.disabled,
  (event) => emit('click', event),
);
</script>

<template>
  <Button
    :aria-disabled="props.disabled || undefined"
    :aria-label="props.text"
    :class="[
      'selection-bar-action',
      { 'selection-bar-action-icon-only': isIconOnly, 'selection-bar-action-compact': isCompact },
    ]"
    :color="props.color"
    :title="props.text"
    size="small"
    variant="ghost"
    @click="onClick"
  >
    <slot name="icon" />
    <Block v-if="!isIconOnly" class="selection-bar-action-text" tag="span">{{ props.text }}</Block>
    <Block v-if="$slots.trailing && !isCompact" class="selection-bar-action-trailing" tag="span"
      ><slot name="trailing"
    /></Block>
  </Button>
</template>

<style scoped>
/* Two of this component's own classes outrank the Button's single size class, which sets the padding */
.selection-bar-action.selection-bar-action-icon-only {
  padding: 7px;
}

/* While the bar hides its labels every button is as wide as its icon plus the padding of the compact bar */
.selection-bar-action.selection-bar-action-compact {
  padding: 7px 9px;
}
</style>
