<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import MarkdownEditor from '@/components/document/MarkdownEditor.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPageEditor } from '@/composables/useWikiPageEditor.js';

/**
 * The Markdown editor in place of a wiki page's text, with a notice in it when its file changed or went away
 * meanwhile. Its notice and its buttons stay at the bottom of the window.
 */
const { names, state, base, theirs, isSaving, attach, save, discard, drop, keep, take, copy, reload } =
  useWikiPageEditor();
const { target } = useWikiEditing();

const isBlocked = computed(() => ['conflict', 'deleted'].includes(state.value));
</script>

<template>
  <Block data-component="WikiPageEditor">
    <MarkdownEditor
      :ref="attach"
      :aria-label="names.label"
      :path="`docs/wiki/${target}.md`"
      :readonly="isSaving"
      :save-disabled="isBlocked"
      :source="base.value"
      sticky-footer
      @cancel="discard"
      @save="save"
    >
      <template #notice="notice">
        <ConflictNotice
          :code="names.said"
          :keep-disabled="notice.isSending"
          :path="`docs/wiki/${target}.md`"
          :state="state"
          :theirs="theirs"
          inset
          markdown
          @copy="copy"
          @discard="drop"
          @keep="keep"
          @reload="reload"
          @take="take"
        />
      </template>
    </MarkdownEditor>
  </Block>
</template>
