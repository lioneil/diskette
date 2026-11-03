<script setup>
import { useId } from 'vue';
import ControlHint from './ControlHint.vue';

/**
 * A labelled radio button for a group that shares one v-model, with an optional hint under its label that describes
 * the radio. Other attributes, such as the group's `name`, go to the input.
 *
 * @typedef {Object} Props
 * @property {string} value - The value the group's v-model takes when this option is chosen.
 * @property {string} [hint=''] - Help shown under the label and read as the radio's description.
 */

/** @type {Props} */
defineProps({
  value: { type: String, required: true },
  hint: { type: String, default: '' },
});
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const hintId = useId();
</script>

<template>
  <div class="radio-option">
    <label class="radio">
      <input
        v-bind="$attrs"
        v-model="model"
        type="radio"
        :value="value"
        :aria-describedby="hint ? hintId : undefined"
      />
      <slot />
    </label>
    <ControlHint v-if="hint" :id="hintId" class="radio-hint">{{ hint }}</ControlHint>
  </div>
</template>

<style scoped>
/* The hint starts under the label text: the 16px radio plus its 8px gap. The scoped attribute also lets it outrank a
   dialog body's paragraph margin. */
.radio-hint {
  margin: 2px 0 0 24px;
}
</style>
