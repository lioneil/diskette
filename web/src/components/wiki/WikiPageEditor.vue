<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import MarkdownEditor from '@/components/document/MarkdownEditor.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';

/**
 * The Markdown editor in place of a wiki page's text, with a notice in it when its file changed or went away
 * meanwhile. Its notice and its buttons stay at the bottom of the window.
 */
const props = defineProps({
  /** The path of the page being edited. */
  target: { type: String, required: true },
  /** The open edit. */
  edit: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useWikiEdit.js').useWikiEdit>>} */ (
      Object
    ),
    required: true,
  },
});

const isBlocked = computed(() => ['conflict', 'deleted'].includes(props.edit.session.state.value));
</script>

<template>
  <Block data-component="WikiPageEditor">
    <MarkdownEditor
      :ref="props.edit.attach"
      :aria-label="props.edit.names.value.label"
      :save-disabled="isBlocked"
      :source="props.edit.session.base.value.value"
      sticky-footer
      @cancel="props.edit.discard"
      @save="props.edit.save"
    >
      <template #notice="notice">
        <ConflictNotice
          :code="props.edit.names.value.said"
          :keep-disabled="notice.isSending"
          :state="props.edit.session.state.value"
          :theirs="props.edit.session.theirs.value"
          inset
          markdown
          @copy="props.edit.copy"
          @discard="props.edit.drop"
          @keep="props.edit.keep"
          @reload="props.edit.reload"
          @take="props.edit.take"
        />
      </template>
    </MarkdownEditor>
  </Block>
</template>
