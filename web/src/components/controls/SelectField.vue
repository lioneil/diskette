<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Grid from '@/components/containers/Grid.vue';
import ControlDetails from '@/components/controls/ControlDetails.vue';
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
import { makeSearchableProps } from '@/props/makeSearchableProps.js';

/**
 * A labelled select: a button that opens a menu of radio items, with a line under it for a hint or an error. The
 * arrow keys on the closed button step the choice. The class and style go to the root, and other attributes go to
 * the button. The prepend slot draws what leads the value, and the type and priority slots draw the menu rows that
 * lead with a type or a priority.
 */
const props = defineProps({
  ...makeControlProps(),
  ...makeSearchableProps(),
  ...makeItemsProps({
    /** The menu's items. */
    items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */ ([]),
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it. */
    itemValue: 'key',
  }),
  /** The chosen value's text, drawn in the button. */
  value: { type: String, default: '' },
  /** What a screen reader hears before the new value when the arrows step the choice, such as `Type`. */
  name: { type: String, default: '' },
  /** Whether the label sits beside the button on one line instead of above it. */
  inline: { type: Boolean, default: false },
  /** The button's size, `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
  /** Whether the button takes focus when it mounts. */
  autofocus: { type: Boolean, default: false },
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
  <Grid
    gap="x-small"
    :template="props.inline ? 'auto auto' : ''"
    v-bind="rootAttrs"
    :class="['select-field', { 'select-field-invalid': isInvalid, 'select-field-inline': props.inline }]"
  >
    <ControlLabel v-if="props.label" :id="`${controlId}-label`" :inline="props.inline" :for="controlId">{{
      props.label
    }}</ControlLabel>
    <DropMenu
      :items="props.items"
      :item-title="props.itemTitle"
      :item-value="props.itemValue"
      :searchable="props.searchable"
      :search-aria-label="props.searchAriaLabel"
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
          :size="props.size"
          :autofocus="props.autofocus"
          :disabled="props.disabled"
          :invalid="isInvalid"
          :aria-labelledby="props.label ? `${controlId}-label ${controlId}` : elementAttrs['aria-labelledby']"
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
    <ControlDetails
      v-if="hasDetails"
      :messages="messages"
      :error-id="errorId"
      :hint="props.hint"
      :hint-id="hintId"
      :invalid="isInvalid"
      :shows-hint="showsHint"
      :reserved="reservesDetails"
    />
  </Grid>
</template>

<style scoped>
:where(.select-field) {
  min-width: 0;
}

.select-field-inline {
  align-items: center;
  justify-content: start;
}
</style>
