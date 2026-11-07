<script setup>
import SlideYTransition from '@/components/animations/SlideYTransition.vue';
import Block from '@/components/containers/Block.vue';
import Grid from '@/components/containers/Grid.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import { useComposition } from '@/composables/useComposition.js';
import { useControlDetails } from '@/composables/useControlDetails.js';
import { useControlHint } from '@/composables/useControlHint.js';
import { useControlId } from '@/composables/useControlId.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeControlProps } from '@/props/makeControlProps.js';

/**
 * A labelled single-line field. Enter emits commit and Escape emits cancel, both with the default prevented so
 * the drawer's own Escape handling leaves the drawer open. The class and style go to the root, and other attributes
 * go to the input. The append slot puts content beside the box, level with the input.
 */
const props = defineProps(
  /** The shared control props come from makeControlProps: label, hint, errorMessages, hideDetails and disabled. */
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
const { onEnter, onEscape } = useComposition({ enter: emit.bind(null, 'commit'), escape: emit.bind(null, 'cancel') });
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const { controlId } = useControlId();
const { rootAttrs, elementAttrs } = useSplitAttrs();
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { hasDetails, reservesDetails } = useControlDetails(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails });
</script>

<template>
  <Grid
    gap="x-small"
    :template="$slots.append ? 'minmax(0, 1fr) max-content' : ''"
    v-bind="rootAttrs"
    :class="[
      'text-field',
      `text-field-size-${props.size}`,
      { 'text-field-invalid': isInvalid, 'text-field-appended': $slots.append, 'text-field-labelled': props.label },
    ]"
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
        @keydown.enter="onEnter"
        @keydown.esc="onEscape"
      />
    </ControlField>
    <Block v-if="$slots.append" class="text-field-append"><slot name="append" /></Block>
    <Block v-if="hasDetails" :class="['text-field-details', { 'text-field-details-reserved': reservesDetails }]">
      <SlideYTransition>
        <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
        <ControlHint v-else-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
      </SlideYTransition>
    </Block>
  </Grid>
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
    font-size: max(16px, 1em);
  }
}

.text-field-details {
  padding-left: var(--space-3);
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 16px;
}

.text-field-details:not(.text-field-details-reserved):empty {
  display: none;
}

.text-field-details-reserved {
  min-height: 16px;
}

.text-field-appended {
  column-gap: var(--space-2);
}

.text-field-appended > :not(.text-field-append) {
  grid-column: 1;
}

.text-field-append {
  grid-column: 2;
  grid-row: 1;
  align-self: center;
}

.text-field-labelled .text-field-append {
  grid-row: 2;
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
