<script setup>
import SlideYTransition from '@/components/animations/SlideYTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlSelection from '@/components/controls/ControlSelection.vue';
import { useControlDetails } from '@/composables/useControlDetails.js';
import { useControlHint } from '@/composables/useControlHint.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeControlProps } from '@/props/makeControlProps.js';

/**
 * A labelled on and off switch bound to a Boolean model. It is a checkbox with the switch role. The hint or the
 * errors show under the label, starting under the label text.
 */
const props = defineProps({
  ...makeControlProps(),
});
defineOptions({ inheritAttrs: false });
const { rootAttrs, elementAttrs } = useSplitAttrs();
const model = defineModel({ type: Boolean, default: false });
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { hasDetails, reservesDetails } = useControlDetails(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails });
</script>

<template>
  <Flex
    :class="['switch', { 'switch-disabled': props.disabled }]"
    align="start"
    direction="column"
    gap="none"
    v-bind="rootAttrs"
  >
    <ControlSelection
      v-model="model"
      :aria-describedby="describedBy"
      :aria-invalid="isInvalid ? 'true' : undefined"
      :disabled="props.disabled"
      role="switch"
      type="checkbox"
      v-bind="elementAttrs"
    >
      <template #visual="{ checked }">
        <Sheet border border-color="strong" class="switch-track" rounded="pill" tag="span">
          <Sheet :class="['switch-thumb', { 'switch-thumb-checked': checked }]" rounded="pill" tag="span" />
        </Sheet>
      </template>
      {{ props.label }}
    </ControlSelection>
    <Block v-if="hasDetails" :class="['switch-details', { 'switch-details-reserved': reservesDetails }]">
      <SlideYTransition>
        <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
        <ControlHint v-else-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
      </SlideYTransition>
    </Block>
  </Flex>
</template>

<style scoped>
.switch .switch-track {
  position: relative;
  display: block;
  flex-shrink: 0;
  width: 30px;
  height: 18px;
  border-width: 1.5px;
  transition:
    background var(--dur-instant) var(--ease-out),
    border-color var(--dur-instant) var(--ease-out);
}

.switch .switch-track:has(.switch-thumb-checked) {
  border-color: var(--accent);
  background: var(--accent);
}

.switch .switch-thumb {
  position: absolute;
  top: 50%;
  left: 2px;
  width: 12px;
  height: 12px;
  margin-top: -6px;
  background: var(--text-dim);
  transition:
    transform var(--dur-instant) var(--ease-out),
    background var(--dur-instant) var(--ease-out);
}

.switch .switch-thumb.switch-thumb-checked {
  background: var(--on-accent);
  transform: translateX(12px);
}

/* The details start under the label text: the 30px track plus its 8px gap. */
.switch-details {
  margin: var(--space-1) 0 0 calc(30px + var(--space-2));
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 16px;
}

.switch-details:not(.switch-details-reserved):empty {
  display: none;
}

.switch-details-reserved {
  min-height: 16px;
}

.switch-disabled {
  opacity: 0.45;
}

@media (prefers-reduced-motion: reduce) {
  .switch .switch-track,
  .switch .switch-thumb {
    transition: none;
  }
}
</style>
