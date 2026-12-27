<script setup>
// The Settings dialog's header on a phone: the name of what is on screen, with a back button over a category.
import ModalHeader from '@/components/containers/ModalHeader.vue';
import Button from '@/components/controls/Button.vue';
import IconArrowLeft from '@/components/icons/IconArrowLeft.vue';
import { useSettingsCategories } from '@/composables/useSettingsCategories.js';

const { heading, isListShown, showList } = useSettingsCategories();
</script>

<template>
  <ModalHeader :title="heading">
    <template v-if="!isListShown" #prepend>
      <Button v-autofocus aria-label="Back to Settings" icon @click="showList"><IconArrowLeft /></Button>
    </template>
  </ModalHeader>
</template>
