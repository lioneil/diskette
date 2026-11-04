<script setup>
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useTitleEdit } from '@/composables/useTitleEdit.js';

// The ticket's title. Where the board may write it is a button that turns into a field, with a notice over it when
// the ticket changed on disk meanwhile.
const props = defineProps({
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
});

const { canWrite } = useMeta();
const { isEditing, draft, error, session, begin, commit, cancel, leave, keep, take, copyMine, reload } = useTitleEdit(
  () => props.ticket,
  props.writes,
);
</script>

<template>
  <div class="dk-title-wrap">
    <ConflictNotice
      v-if="isEditing"
      :code="ticket.code"
      :state="session.state.value"
      :theirs="session.theirs.value"
      @keep="keep"
      @take="take"
      @copy="copyMine"
      @reload="reload"
    />
    <h2 class="kd-title">
      <template v-if="!canWrite">{{ ticket.title }}</template>
      <TextField
        v-else-if="isEditing"
        v-model="draft"
        label=""
        autofocus="select"
        aria-label="Title"
        autocomplete="off"
        :error-messages="error"
        @commit="commit"
        @cancel="cancel"
        @blur="leave"
      />
      <Button v-else variant="bare" class="dk-title-btn" @click="begin"
        >{{ ticket.title }}<span class="sr-only"> (rename)</span></Button
      >
    </h2>
  </div>
</template>

<style scoped>
.dk-title-wrap {
  margin: 0 0 16px;
}
.dk-title-wrap .kd-title {
  margin: 0;
}
.dk-title-btn {
  display: block;
  width: calc(100% + 16px);
  margin: -4px -8px;
  padding: 4px 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: text;
  transition:
    border-color var(--dur-instant) var(--ease),
    background var(--dur-instant) var(--ease);
}
.dk-title-btn:hover {
  border-color: var(--border-strong);
  background: var(--surface);
}
.kd-title :deep(.field) {
  width: calc(100% + 16px);
  margin: -4px -8px;
}
/* The title field takes the heading's font, so its height follows the font. */
.kd-title :deep(.input) {
  font: inherit;
  height: auto;
  padding-block: 9px;
}
.kd-title :deep(.field-hint) {
  margin: 8px 0 0;
  font-size: var(--fs-sm);
  color: var(--error);
}
@media (max-width: 760px) {
  .kd-title :deep(.input) {
    font-size: 16px;
  }
}
</style>
