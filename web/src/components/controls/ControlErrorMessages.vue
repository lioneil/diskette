<script setup>
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';

const props = defineProps({
  /** The id the control's `aria-describedby` points to. */
  id: { type: String, required: true },
  /** The messages to list, one per item. */
  messages: { type: /** @type {import('vue').PropType<string[]>} */ (Array), required: true },
});
</script>

<template>
  <List :id="props.id" class="control-error-messages">
    <ListItem v-for="message in props.messages" :key="message" class="control-error-messages-item">
      {{ message }}
    </ListItem>
  </List>
</template>

<style scoped>
.control-error-messages {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 12px;
  font-weight: bold;
  color: var(--error);
}
</style>
