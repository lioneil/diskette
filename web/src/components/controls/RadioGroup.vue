<script setup>
import { useId } from 'vue';
import RadioOption from './RadioOption.vue';

/**
 * A labelled group of radio buttons that share one choice. The label is the group's legend, and every option's input
 * takes the group's name, so the arrow keys move between them.
 *
 * @typedef {Object} Option
 * @property {string} value - The value the v-model takes when the option is chosen.
 * @property {string} label - The option's visible label.
 * @property {string} [hint] - Help shown under the option's label and read as its description.
 *
 * @typedef {Object} Props
 * @property {string} label - The group's legend.
 * @property {Option[]} options - The options, in order.
 */

/** @type {Props} */
defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true },
});
const model = defineModel({ type: String, default: '' });
const name = useId();
</script>

<template>
  <fieldset class="radio-group">
    <legend>{{ label }}</legend>
    <RadioOption
      v-for="option in options"
      :key="option.value"
      v-model="model"
      :name="name"
      :value="option.value"
      :hint="option.hint"
    >
      {{ option.label }}
    </RadioOption>
  </fieldset>
</template>

<style scoped>
.radio-group legend {
  margin-bottom: 10px;
  font-size: var(--fs-ui);
  font-weight: 600;
}
</style>
