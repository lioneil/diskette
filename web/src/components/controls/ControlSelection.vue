<script setup>
import { toRef } from 'vue';
import { useSelection } from '@/composables/useSelection.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';

const props = defineProps({
  /** The type of control: `checkbox` or `radio`. */
  type: { type: /** @type {import('vue').PropType<'checkbox' | 'radio'>} */ (String), required: true },
  /** The value a radio, or a checkbox in a group, stands for. */
  value: { type: null, default: undefined },
  /** The model value of a checked single checkbox. */
  trueValue: { type: null, default: true },
  /** The model value of an unchecked single checkbox. */
  falseValue: { type: null, default: false },
});
const model = defineModel({ type: null, default: undefined });
const { isChecked, select } = useSelection({
  model,
  type: toRef(props, 'type'),
  value: toRef(props, 'value'),
  trueValue: toRef(props, 'trueValue'),
  falseValue: toRef(props, 'falseValue'),
});
const { rootAttrs, elementAttrs } = useSplitAttrs();
defineOptions({ inheritAttrs: false });
</script>

<template>
  <label class="control-selection" v-bind="rootAttrs">
    <input
      :checked="isChecked"
      :type="props.type"
      class="control-selection-input"
      v-bind="elementAttrs"
      @change="select(/** @type {HTMLInputElement} */ ($event.target).checked)"
    />
    <span class="control-selection-visual"><slot :checked="isChecked" name="visual" /></span>
    <span class="control-selection-label"><slot /></span>
  </label>
</template>

<style scoped>
.control-selection {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  cursor: pointer;
  font-size: var(--fs-md);
  color: var(--text);
}

.control-selection-input {
  position: absolute;
  width: 16px;
  height: 16px;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.control-selection-input:focus-visible + .control-selection-visual {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
  border-radius: var(--radius-pill);
}

.control-selection:has(.control-selection-input:disabled),
.control-selection-input:disabled {
  cursor: default;
}
</style>
