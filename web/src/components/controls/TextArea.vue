<script setup>
import { ref } from 'vue';
import SlideYTransition from '@/components/animations/SlideYTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import { useAutoGrow } from '@/composables/useAutoGrow.js';
import { useControlDetails } from '@/composables/useControlDetails.js';
import { useControlHint } from '@/composables/useControlHint.js';
import { useControlId } from '@/composables/useControlId.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeControlProps } from '@/props/makeControlProps.js';

/** A labelled multi-line field. The class and style go to the root, and other attributes go to the textarea. */
const props = defineProps(
  /** The shared control props come from makeControlProps: label, hint, errorMessages, hideDetails and disabled. */
  makeControlProps({
    /** Focus the textarea when it mounts. 'select' also selects its text. */
    autofocus: { type: [Boolean, String], default: false },
    /** Whether the height follows the text, at least `rows` lines, with no scrollbar and no resize handle. */
    autoGrow: { type: Boolean, default: false },
    /** The text size: `default` sets the control's own, `inherit` takes the surrounding text's. */
    size: { type: /** @type {import('vue').PropType<'default' | 'inherit'>} */ (String), default: 'default' },
    /** The look of the box: `outlined` draws the border, `plain` leaves the control bare. */
    variant: { type: /** @type {import('vue').PropType<'outlined' | 'plain'>} */ (String), default: 'outlined' },
  }),
);
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const input = ref(null);
useAutoGrow(
  input,
  () => model.value,
  () => props.autoGrow,
);
const { controlId } = useControlId();
const { rootAttrs, elementAttrs } = useSplitAttrs();
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { hasDetails, reservesDetails } = useControlDetails(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails });
</script>

<template>
  <Flex
    direction="column"
    gap="x-small"
    v-bind="rootAttrs"
    :class="['text-area', `text-area-size-${props.size}`, { 'text-area-invalid': isInvalid }]"
  >
    <ControlLabel v-if="props.label" :for="controlId">{{ props.label }}</ControlLabel>
    <ControlField :invalid="isInvalid" :disabled="props.disabled" :variant="props.variant">
      <textarea
        v-bind="elementAttrs"
        :id="controlId"
        ref="input"
        v-model="model"
        v-autofocus="props.autofocus"
        :class="['text-area-input', { 'text-area-input-grow': props.autoGrow }]"
        :disabled="props.disabled"
        :aria-invalid="isInvalid ? 'true' : undefined"
        :aria-describedby="describedBy"
      ></textarea>
    </ControlField>
    <Block v-if="hasDetails" :class="['text-area-details', { 'text-area-details-reserved': reservesDetails }]">
      <SlideYTransition>
        <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
        <ControlHint v-else-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
      </SlideYTransition>
    </Block>
  </Flex>
</template>

<style scoped>
:where(.text-area) {
  min-width: 0;
}

:where(.text-area-size-default) {
  font-size: var(--fs-ui);
}

.text-area-size-default .text-area-input {
  line-height: 1.45;
}

@media (max-width: 760px) {
  :where(.text-area) {
    font-size: max(16px, 1em);
  }
}

.text-area-details {
  padding-left: var(--space-3);
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 16px;
}

.text-area-details:not(.text-area-details-reserved):empty {
  display: none;
}

.text-area-details-reserved {
  min-height: 16px;
}

.text-area-input {
  display: block;
  flex: 1;
  width: 100%;
  min-height: var(--text-area-min-height, 82px);
  padding: 9px 11px;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  outline: none;
  resize: vertical;
}

.text-area-input-grow {
  min-height: var(--text-area-min-height, 0);
  overflow: hidden;
  resize: none;
}

.text-area-input::placeholder {
  color: var(--text-dim);
}

.text-area-input:disabled {
  color: var(--text-dim);
  cursor: not-allowed;
}
</style>
