<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import ControlField from '@/components/controls/ControlField.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * A button that looks like a select and opens a menu. The slot draws what leads the value, such as a dot. The class
 * and style go to the root, and other attributes, such as a menu's trigger listeners, go to the button. A caller names
 * it with `aria-label`; without one the visible text names it. `disabled` gives the field its disabled look, and Tab
 * skips it.
 */
const props = defineProps({
  ...makeDisabledProps(),
  /** Whether the menu it opens is open. */
  expanded: { type: Boolean, default: false },
  /** The chosen value, drawn after the slot. */
  value: { type: String, default: '' },
  /** `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
  /** Whether the value is invalid: the field shows its error look. */
  invalid: { type: Boolean, default: false },
  /** Whether the button takes focus when it mounts. */
  autofocus: { type: Boolean, default: false },
});
defineOptions({ inheritAttrs: false });
const { rootAttrs, elementAttrs } = useSplitAttrs();
</script>

<template>
  <ControlField
    v-bind="rootAttrs"
    :class="['select-button', `select-button-${props.size}`]"
    :disabled="props.disabled"
    :invalid="props.invalid"
  >
    <Button
      v-autofocus="props.autofocus"
      v-bind="elementAttrs"
      :aria-expanded="props.expanded"
      :disabled="props.disabled"
      aria-haspopup="menu"
      class="select-button-button"
      unstyled
    >
      <Flex align="center" gap="small" tag="span">
        <slot />
        <Block class="select-button-value" tag="span">{{ props.value }}</Block>
      </Flex>
    </Button>
    <template #append>
      <IconChevronDown class="select-button-chevron" size="x-small" />
    </template>
  </ControlField>
</template>

<style scoped>
.select-button {
  position: relative;
  font-size: 14px;
}

.select-button.select-button-small {
  width: fit-content;
  font-size: var(--fs-md);
}

.select-button-button {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  outline: none;
}

/* As tall as a default text field's input, so a form's fields line up */
.select-button-default .select-button-button {
  height: 32px;
  padding: 0 28px 0 11px;
}

.select-button-small .select-button-button {
  padding: 5px 28px 5px 8px;
}

.select-button-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.select-button-chevron {
  position: absolute;
  top: 50%;
  right: 10px;
  color: var(--text-dim);
  transform: translateY(-50%);
  pointer-events: none;
}

@media (max-width: 760px) {
  .select-button-default {
    font-size: 16px;
  }
}
</style>
