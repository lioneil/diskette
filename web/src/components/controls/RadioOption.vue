<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlSelection from '@/components/controls/ControlSelection.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useControlHint } from '@/composables/useControlHint.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useRadioGroup } from '@/composables/useRadioGroup.js';
import { makeHintProps } from '@/props/makeHintProps.js';

/** A labelled radio button for a `RadioGroup`, with an optional hint under its label that describes the radio. */
const props = defineProps({
  ...makeHintProps(),
  /** The value the group's model takes when this option is chosen. */
  value: { type: String, required: true },
});
const { model, name } = useRadioGroup();
const { hintId, hasHint } = useControlHint(props);
const { describedBy } = useDescribedBy({ hintId, hasHint });
</script>

<template>
  <Block class="radio-option">
    <ControlSelection v-model="model" :aria-describedby="describedBy" :name="name" :value="props.value" type="radio">
      <template #visual="{ checked }">
        <Sheet border border-color="strong" class="radio-option-dot" rounded="pill" tag="span">
          <Flex align="center" class="radio-option-dot-row" justify="center" tag="span">
            <StatusDot
              :class="['radio-option-mark', { 'radio-option-mark-checked': checked }]"
              bg-color="var(--accent)"
            />
          </Flex>
        </Sheet>
      </template>
      <slot />
    </ControlSelection>
    <ControlHint v-if="hasHint" :id="hintId" class="radio-option-hint">{{ props.hint }}</ControlHint>
  </Block>
</template>

<style scoped>
.radio-option .radio-option-dot {
  display: block;
  width: 16px;
  height: 16px;
  border-width: 1.5px;
  transition: border-color var(--dur-instant) var(--ease);
}

.radio-option .radio-option-dot:has(.radio-option-mark-checked) {
  border-color: var(--accent);
}

.radio-option-dot-row {
  width: 100%;
  height: 100%;
}

.radio-option-mark {
  transform: scale(0);
  transition: transform var(--dur-instant) var(--ease-out);
}

.radio-option-mark.radio-option-mark-checked {
  transform: scale(1);
}

/* The hint starts under the label text: the 16px radio plus its 8px gap. */
.radio-option .radio-option-hint {
  margin: var(--space-1) 0 0 24px;
}
</style>
