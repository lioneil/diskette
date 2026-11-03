<script setup>
/**
 * A labelled radio button for a group that shares one v-model. Other attributes go to the input.
 *
 * @typedef {Object} Props
 * @property {string} value - The value the group's v-model takes when this option is chosen.
 */

/** @type {Props} */
defineProps({
  value: { type: String, required: true },
});
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
</script>

<template>
  <label class="radio">
    <input v-bind="$attrs" v-model="model" type="radio" :value="value" />
    <slot />
  </label>
</template>
