<script setup>
import Block from '@/components/containers/Block.vue';
import InfoNote from '@/components/feedback/InfoNote.vue';
</script>

<template>
  <Block class="cli-hint">
    <InfoNote><slot /></InfoNote>
  </Block>
</template>

<style scoped>
.cli-hint {
  margin: 14px 0 0;
}
</style>
