<script setup>
import Block from '@/components/containers/Block.vue';
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useComposition } from '@/composables/useComposition.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTitleEdit } from '@/composables/useTitleEdit.js';

// The ticket's title. Where the board may write it is a button that turns into a field, with a notice over it when
// the ticket changed on disk meanwhile.
const props = defineProps({
  /** The open ticket. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The ticket's write store; without it the title is plain text. */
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
  <Block class="ticket-title">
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
    <h2 class="ticket-title-heading">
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
      <Button v-else variant="plain" class="ticket-title-button" @click="begin"
        >{{ ticket.title }}<VisuallyHidden> (rename)</VisuallyHidden></Button
      >
    </h2>
  </Block>
</template>

<style scoped>
.ticket-title {
  display: flow-root;
  margin: 0 0 16px;
}
.ticket-title-heading {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title);
  line-height: 1.25;
  color: var(--heading);
}
@media (max-width: 760px) {
  .ticket-title-heading {
    font-size: var(--fs-title-sm);
  }
}
.ticket-title-button {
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
.ticket-title-button:hover {
  border-color: var(--border-strong);
  background: var(--surface);
}
.ticket-title-field {
  width: calc(100% + 22px);
  margin: -9px -11px;
}
</style>
