<script setup>
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useComposition } from '@/composables/useComposition.js';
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
const { isEditing, draft, error, session, begin, commit, cancel, beforeInput, leave, keep, take, copyMine, reload } =
  useTitleEdit(() => props.ticket, props.writes);
const { onEnter, onEscape } = useComposition({ enter: commit, escape: cancel });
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
      <TextArea
        v-else-if="isEditing"
        v-model="draft"
        class="ticket-title-field"
        auto-grow
        rows="1"
        size="inherit"
        label=""
        autofocus="select"
        aria-label="Title"
        autocomplete="off"
        enterkeyhint="done"
        aria-keyshortcuts="Enter Escape"
        :error-messages="error"
        @beforeinput="beforeInput"
        @keydown.enter="onEnter"
        @keydown.esc="onEscape"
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
  display: flow-root;
  margin: 0 0 16px;
}
.dk-title-wrap h2.kd-title {
  margin: 0;
}
.dk-title-btn {
  display: block;
  width: calc(100% + 22px);
  margin: -9px -11px 11px;
  padding: 9px 11px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  cursor: text;
  transition:
    border-color var(--dur-instant) var(--ease),
    background var(--dur-instant) var(--ease);
}
.dk-title-btn:hover {
  border-color: var(--border-strong);
  background: var(--surface);
}
.ticket-title-field {
  width: calc(100% + 22px);
  margin: -9px -11px;
}
</style>
