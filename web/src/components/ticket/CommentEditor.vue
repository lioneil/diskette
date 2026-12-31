<script setup>
import { computed, useTemplateRef } from 'vue';
import MarkdownEditor from '@/components/document/MarkdownEditor.vue';
import Banner from '@/components/feedback/Banner.vue';
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useCommentEditor } from '@/composables/useCommentEditor.js';
import { useTicketImages } from '@/composables/useTicketImages.js';

// The Markdown editor of one comment, new or open for an edit, with the notice of a newer version on disk and the
// reason a post or a save was refused above its buttons.
const props = defineProps({
  /** The code of the ticket the comment belongs to. */
  code: { type: String, required: true },
  /** The comment writes. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useCommentWrites.js').useCommentWrites>>} */ (
      Object
    ),
    required: true,
  },
  /** The comment being edited; null writes a new one. */
  comment: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Comment>} */ (Object), default: null },
  /** The ticket file's path, which says where a new comment's file goes. */
  ticketPath: { type: String, default: '' },
  /** The tickets root, such as docs/dev. */
  root: { type: String, default: '' },
});

/**
 * The event the editor emits: `close` once its text is posted, saved or dropped.
 *
 * @type {{(e: 'close'): void}}
 */
const emit = defineEmits(['close']);

const editor = useTemplateRef('editor');
const { session, failure, isSending, focus, save, cancel, keep, take, copy } = useCommentEditor(props, editor, () =>
  emit('close'),
);
const isConflicted = computed(() => session.state.value === 'conflict');
const images = useTicketImages(props);

defineExpose({ focus });
</script>

<template>
  <MarkdownEditor
    ref="editor"
    :action="comment ? 'Save' : 'Post'"
    :aria-label="comment ? 'Edit the comment' : 'New comment'"
    :disabled="isConflicted"
    :images="images"
    :path="images.path()"
    :placeholder="comment ? '' : 'Add a comment'"
    :readonly="isSending"
    :source="comment?.body ?? ''"
    :source-height="72"
    :sticky-toolbar="false"
    min-height="72px"
    required
    @cancel="cancel"
    @save="save"
  >
    <template #notice="notice">
      <ConflictNotice
        :keep-disabled="notice.isSending"
        :state="session.state.value"
        :theirs="session.theirs.value"
        code="This comment"
        inset
        markdown
        @copy="copy"
        @keep="keep"
        @take="take"
      />
      <Banner v-if="failure" :body="failure.body" :title="failure.title" color="error" inset location="bottom">
        <template #icon>
          <IconTriangleAlert size="large" />
        </template>
      </Banner>
    </template>
  </MarkdownEditor>
</template>
