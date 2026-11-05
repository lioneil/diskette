<script setup>
import Flex from '@/components/containers/Flex.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import { useControlHint } from '@/composables/useControlHint.js';
import { useControlId } from '@/composables/useControlId.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeControlProps } from '@/props/makeControlProps.js';

/**
 * A labelled single-line field. Enter emits commit and Escape emits cancel, both with the default prevented so
 * the drawer's own Escape handling leaves the drawer open. The class and style go to the root, and other attributes
 * go to the input.
 */
const props = defineProps(
  /** The shared control props come from makeControlProps: label, hint, errorMessages and disabled. */
  makeControlProps({
    /** The input's type attribute. */
    type: { type: String, default: 'text' },
    /** Text shown while the input is empty. */
    placeholder: { type: String, default: '' },
    /** Focus the input when it mounts. 'select' also selects its text. */
    autofocus: { type: [Boolean, String], default: false },
    /** Whether the input is required. */
    required: { type: Boolean, default: false },
    /** The text size: `default` sets the control's own, `inherit` takes the surrounding text's. */
    size: { type: /** @type {import('vue').PropType<'default' | 'inherit'>} */ (String), default: 'default' },
  }),
);
/**
 * Events the field sends to the parent.
 *
 * - `commit` is sent when Enter is pressed.
 * - `cancel` is sent when Escape is pressed.
 *
 * @type {{(e: 'commit'): void, (e: 'cancel'): void}}
 */
const emit = defineEmits(['commit', 'cancel']);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const { controlId } = useControlId();
const { rootAttrs, elementAttrs } = useSplitAttrs();
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid });
</script>

<template>
  <Flex
    direction="column"
    gap="x-small"
    v-bind="rootAttrs"
    :class="['text-field', `text-field-size-${props.size}`, { invalid: isInvalid }]"
  >
    <ControlLabel v-if="props.label" :for="controlId" :required="props.required">{{ props.label }}</ControlLabel>
    <ControlField :invalid="isInvalid" :disabled="props.disabled">
      <input
        v-bind="elementAttrs"
        :id="controlId"
        v-model="model"
        v-autofocus="props.autofocus"
        class="text-field-input"
        :type="props.type"
        :placeholder="props.placeholder"
        :disabled="props.disabled"
        :required="props.required"
        :aria-invalid="isInvalid ? 'true' : undefined"
        :aria-describedby="describedBy"
        @keydown.enter.prevent="emit('commit')"
        @keydown.esc.prevent="emit('cancel')"
      />
    </ControlField>
    <ControlHint v-if="showsHint" :id="hintId" class="text-field-message">{{ props.hint }}</ControlHint>
    <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" class="text-field-message" />
  </Flex>
</template>

<style scoped>
:where(.text-field) {
  min-width: 0;
}

:where(.text-field-size-default) {
  font-size: var(--fs-ui);
}

@media (max-width: 760px) {
  :where(.text-field) {
    font-size: 16px;
  }
}

.text-field .text-field-message {
  padding-left: var(--space-3);
}

.text-field-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 11px;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  outline: none;
}

.text-field-input::placeholder {
  color: var(--text-dim);
}

.text-field-input:disabled {
  color: var(--text-dim);
  cursor: not-allowed;
}

.text-field-size-inherit .text-field-input {
  height: auto;
  padding-block: 9px;
}
</style>
