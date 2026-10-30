<script setup>
import { useId } from 'vue';

// A labelled multi-line field. Other attributes go to the textarea.
defineProps({ label: { type: String, default: '' } });
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const id = useId();
</script>

<template>
  <div class="field">
    <label v-if="label" class="field-label" :for="id">{{ label }}</label>
    <textarea v-bind="$attrs" :id="id" v-model="model" class="textarea"></textarea>
  </div>
</template>
