<script setup>
import SlideYTransition from '@/components/animations/SlideYTransition.vue';
import Block from '@/components/containers/Block.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Grid from '@/components/containers/Grid.vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import SelectButton from '@/components/controls/SelectButton.vue';
import { useControlDetails } from '@/composables/useControlDetails.js';
import { useControlHint } from '@/composables/useControlHint.js';
import { useControlId } from '@/composables/useControlId.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeControlProps } from '@/props/makeControlProps.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * A labelled select: a button that opens a menu of radio items, with a line under it for a hint or an error. The
 * arrow keys on the closed button step the choice. The class and style go to the root, and other attributes go to
 * the button. The prepend slot draws what leads the value, and the type and priority slots draw the menu rows that
 * lead with a type or a priority.
 */
const props = defineProps({
  ...makeControlProps(),
  ...makeItemsProps({
    /** The menu's items. */
    items: { type: /** @type {import('vue').PropType<import('@/composables/useDropMenu.js').MenuItem[]>} */ (Array) },
    /** The key of an item that holds its label. */
    itemTitle: { default: 'label' },
    /** The key of an item that identifies it. */
    itemValue: { default: 'key' },
  }),
  /** The chosen value's text, drawn in the button. */
  value: { type: String, default: '' },
  /** What a screen reader hears before the new value when the arrows step the choice, such as `Type`. */
  name: { type: String, default: '' },
});
/**
 * Events the field sends to the parent.
 *
 * - `pick` is sent with the key of the item chosen in the menu.
 * - `step` is sent with the new key when the arrow keys on the closed button change the choice.
 *
 * @type {{(e: 'pick', key: string): void, (e: 'step', key: string): void}}
 */
const emit = defineEmits(['pick', 'step']);
defineOptions({ inheritAttrs: false });
const { controlId } = useControlId();
const { rootAttrs, elementAttrs } = useSplitAttrs();
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { hasDetails, reservesDetails } = useControlDetails(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails });
</script>

<template>
  <Grid gap="x-small" v-bind="rootAttrs" :class="['select-field', { 'select-field-invalid': isInvalid }]">
    <ControlLabel v-if="props.label" :id="`${controlId}-label`" :for="controlId">{{ props.label }}</ControlLabel>
    <DropMenu
      :items="props.items"
      :item-title="props.itemTitle"
      :item-value="props.itemValue"
      role="menuitemradio"
      :keep-open="false"
      :name="props.name"
      @pick="emit('pick', $event)"
      @step="emit('step', $event)"
    >
      <template #trigger="{ open, toggle, keys }">
        <SelectButton
          v-bind="elementAttrs"
          :id="controlId"
          :expanded="open"
          :value="props.value"
          :disabled="props.disabled"
          :invalid="isInvalid"
          :aria-labelledby="props.label ? `${controlId}-label ${controlId}` : undefined"
          :aria-invalid="isInvalid ? 'true' : undefined"
          :aria-describedby="describedBy"
          @click="toggle"
          @keydown="keys"
        >
          <slot name="prepend" />
        </SelectButton>
      </template>
      <template v-if="$slots.type" #type="{ item }"><slot name="type" :item="item" /></template>
      <template v-if="$slots.priority" #priority="{ item }"><slot name="priority" :item="item" /></template>
    </DropMenu>
    <Block v-if="hasDetails" :class="['select-field-details', { 'select-field-details-reserved': reservesDetails }]">
      <SlideYTransition>
        <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
        <ControlHint v-else-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
      </SlideYTransition>
    </Block>
  </Grid>
</template>

<style scoped>
:where(.select-field) {
  min-width: 0;
}

.select-field-details {
  padding-left: var(--space-3);
  font-family: var(--font-sans);
  font-weight: 400;
  line-height: 16px;
}

.select-field-details:not(.select-field-details-reserved):empty {
  display: none;
}

.select-field-details-reserved {
  min-height: 16px;
}
</style>
