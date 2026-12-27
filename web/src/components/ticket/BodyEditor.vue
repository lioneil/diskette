<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Markdown from '@/components/document/Markdown.vue';
import MarkdownEditor from '@/components/document/MarkdownEditor.vue';
import MarkdownWindow from '@/components/document/MarkdownWindow.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useBodyEditor } from '@/composables/useBodyEditor.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketImages } from '@/composables/useTicketImages.js';

// The ticket's description. Where the board may write it, a click on it opens the Markdown editor in its place, with a
// notice in it when the ticket changed on disk meanwhile.
const props = defineProps({
  /** The ticket whose description it edits. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The ticket write functions; without them the description reads only. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
  /** The tickets root, such as docs/dev. */
  root: { type: String, default: '' },
  /** The element that scrolls the editor, which keeps the caret in view. */
  scroller: { type: /** @type {import('vue').PropType<HTMLElement>} */ (Object), default: null },
});

const id = useId();
const area = useComponentElement(useTemplateRef('area'));
const editor = useTemplateRef('editor');
const scroller = computed(() => props.scroller);
const { canWrite } = useMeta();
const { isEditing, sourceHeight, session, open, edit, click, save, discard, keep, take, copy, reload } = useBodyEditor(
  () => props.ticket,
  props.writes,
  { area, editor, scroller },
);

const images = useTicketImages(props);

defineExpose({ edit });

const conflicted = computed(() => session.state.value === 'conflict');
</script>

<template>
  <Block ref="area" class="body-editor">
    <MarkdownEditor
      v-if="isEditing"
      ref="editor"
      :disabled="conflicted"
      :images="images"
      :source="session.base.value.value ?? ''"
      :source-height="sourceHeight"
      aria-label="Description"
      class="body-editor-frame"
      @cancel="discard"
      @save="save"
    >
      <template #notice="notice">
        <ConflictNotice
          :code="ticket.code"
          :keep-disabled="notice.isSending"
          :state="session.state.value"
          :theirs="session.theirs.value"
          inset
          markdown
          @copy="copy"
          @keep="keep"
          @reload="reload"
          @take="take"
        />
      </template>
    </MarkdownEditor>
    <Block
      v-else-if="canWrite"
      :aria-describedby="`${id}-hint`"
      class="body-editor-editable"
      tabindex="0"
      @click="click"
      @keydown.enter.self.prevent="open"
      @keydown.space.self.prevent="open"
    >
      <Markdown v-if="ticket.body?.trim()" :path="ticket.path" :root="root" :source="ticket.body" captions mentions />
      <MarkdownWindow v-else>No description yet. Click to add one.</MarkdownWindow>
      <Block :id="`${id}-hint`" hidden tag="span">Click to edit</Block>
    </Block>
    <template v-else>
      <Markdown v-if="ticket.body?.trim()" :path="ticket.path" :root="root" :source="ticket.body" captions mentions />
      <MarkdownWindow v-else>
        No description. Add one with <code>diskette edit {{ ticket.code }} --body</code>.
      </MarkdownWindow>
    </template>
  </Block>
</template>

<style scoped>
/* No top padding, so the description starts level with the fields card beside it; the page body spaces it below the card. */
.body-editor {
  padding: 0 0 14px;
}

/* The read block and the editor frame share one box (1px border, 10px side padding, 6px top padding), so the text
   stays put when the editor opens. */
.body-editor-editable {
  margin: -7px -11px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  cursor: text;
  transition: background var(--dur-instant) var(--ease);
}
.body-editor-editable:hover {
  background: var(--hover);
}
.body-editor-editable:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

.body-editor-frame {
  margin: 0 -11px;
}
</style>
