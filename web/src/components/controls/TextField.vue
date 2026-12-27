<script setup>
import Block from '@/components/containers/Block.vue';
import Grid from '@/components/containers/Grid.vue';
import ControlDetails from '@/components/controls/ControlDetails.vue';
import ControlField from '@/components/controls/ControlField.vue';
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
 * go to the input. The append slot puts content beside the box, level with the input, and the append-inner slot puts
 * it inside the box, at its end.
 */
const props = defineProps({
  ...makeControlProps(),
  /** The input's type attribute, such as `text` or `date`. */
  type: { type: String, default: 'text' },
  /** Text shown while the input is empty. */
  placeholder: { type: String, default: '' },
  /** Focus the input when it mounts. 'select' also selects its text. */
  autofocus: { type: [Boolean, String], default: false },
  /** Whether the input is required. */
  required: { type: Boolean, default: false },
  /** The text size: `default` sets the control's own, `inherit` takes the surrounding text's. */
  size: { type: /** @type {import('vue').PropType<'default' | 'inherit'>} */ (String), default: 'default' },
});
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
    :class="[
      'text-field',
      `text-field-size-${props.size}`,
      { 'text-field-invalid': isInvalid, 'text-field-appended': $slots.append, 'text-field-labelled': props.label },
    ]"
    :template="$slots.append ? 'minmax(0, 1fr) max-content' : ''"
    gap="x-small"
    v-bind="rootAttrs"
  >
    <ControlLabel v-if="props.label" :for="controlId" :required="props.required">{{ props.label }}</ControlLabel>
    <ControlField :disabled="props.disabled" :invalid="isInvalid">
      <input
        v-bind="elementAttrs"
        :id="controlId"
        v-model="model"
        v-autofocus="props.autofocus"
        :aria-describedby="describedBy"
        :aria-invalid="isInvalid ? 'true' : undefined"
        :disabled="props.disabled"
        :placeholder="props.placeholder"
        :required="props.required"
        :type="props.type"
        class="text-field-input"
        @keydown.enter="onEnter"
        @keydown.esc="onEscape"
      />
      <template v-if="$slots['append-inner']" #append><slot name="append-inner" /></template>
    </ControlField>
    <Block v-if="$slots.append" class="text-field-append"><slot name="append" /></Block>
    <ControlDetails
      v-if="hasDetails"
      :error-id="errorId"
      :hint="props.hint"
      :hint-id="hintId"
      :invalid="isInvalid"
      :messages="messages"
      :reserved="reservesDetails"
      :shows-hint="showsHint"
    />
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
