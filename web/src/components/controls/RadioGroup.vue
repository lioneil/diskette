<script setup>
import { useId } from 'vue';
import ControlDetails from '@/components/controls/ControlDetails.vue';
import ControlGroup from '@/components/controls/ControlGroup.vue';
import { useControlDetails } from '@/composables/useControlDetails.js';
import { useControlHint } from '@/composables/useControlHint.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useRadioGroup } from '@/composables/useRadioGroup.js';
import { makeControlProps } from '@/props/makeControlProps.js';

/**
 * A labelled group of `RadioOption` children that share one choice. The label is the group's legend, and every
 * option's input takes the group's name, so the arrow keys move between them. Pass a label: the legend is the group's
 * accessible name. The hint or the errors show under the options, and a disabled group disables every option.
 */
const props = defineProps({
  ...makeControlProps(),
});
const model = defineModel({ type: String, default: '' });
useRadioGroup({ model, name: useId() });
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { hasDetails, reservesDetails } = useControlDetails(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails });
</script>

<template>
  <ControlGroup :aria-describedby="describedBy" :disabled="props.disabled" :legend="props.label" class="radio-group">
    <slot />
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
  </ControlGroup>
</template>

<style scoped>
.radio-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
</style>
