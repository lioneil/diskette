<script setup>
import { useTemplateRef } from 'vue';
import SlideYTransition from '@/components/animations/SlideYTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import { useControlDetails } from '@/composables/useControlDetails.js';
import { useControlHint } from '@/composables/useControlHint.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useIndeterminate } from '@/composables/useIndeterminate.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeControlProps } from '@/props/makeControlProps.js';

/**
 * A labelled checkbox bound to a Boolean model. It draws the browser's own box, so the box looks like every
 * checkbox on the page. The hint or the errors show under the label, starting under the label text.
 */
const props = defineProps({
  ...makeControlProps(),
  /** Draws the box as mixed, a dash in place of a tick. It sets the input's `indeterminate` property. */
  indeterminate: { type: Boolean, default: false },
});
defineOptions({ inheritAttrs: false });
const { rootAttrs, elementAttrs } = useSplitAttrs();
const model = defineModel({ type: Boolean, default: false });
const input = useTemplateRef('input');
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { hasDetails, reservesDetails } = useControlDetails(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails });
useIndeterminate(input, props);
</script>

<template>
  <Flex
    direction="column"
    align="start"
    gap="none"
    :class="['checkbox', { 'checkbox-disabled': props.disabled }]"
    v-bind="rootAttrs"
  >
    <Flex tag="label" direction="row" align="center" gap="small" class="checkbox-label">
      <input
        ref="input"
        v-model="model"
        class="checkbox-input"
        type="checkbox"
        :disabled="props.disabled"
        :aria-invalid="isInvalid ? 'true' : undefined"
        :aria-describedby="describedBy"
        v-bind="elementAttrs"
      />
      <Block v-if="props.label" tag="span">{{ props.label }}</Block>
    </Flex>
    <Block v-if="hasDetails" :class="['checkbox-details', { 'checkbox-details-reserved': reservesDetails }]">
      <SlideYTransition>
        <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
        <ControlHint v-else-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
      </SlideYTransition>
    </Block>
  </Flex>
</template>

<style scoped>
.checkbox-label {
  cursor: pointer;
  font-size: var(--fs-md);
  color: var(--text);
}

.checkbox-input {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

/* The details start under the label text: the 14px box plus its 8px gap. */
.checkbox-details {
  margin: var(--space-1) 0 0 calc(14px + var(--space-2));
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 16px;
}

.checkbox-details:not(.checkbox-details-reserved):empty {
  display: none;
}

.checkbox-details-reserved {
  min-height: 16px;
}

.checkbox-disabled {
  opacity: 0.45;
}

.checkbox-disabled .checkbox-label,
.checkbox-disabled .checkbox-input {
  cursor: default;
}
</style>
