<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import HighlightedText from '@/components/controls/HighlightedText.vue';
import Badge from '@/components/feedback/Badge.vue';
import Avatar from '@/components/images/Avatar.vue';
import { useTextMatches } from '@/composables/useTextMatches.js';

// One member in the list that opens on @ in the Markdown editor: avatar, name and handle on one line.
const props = defineProps({
  /** The member the option stands for. */
  member: {
    type: /** @type {import('vue').PropType<{ handle: string, name: string, isAgent: boolean }>} */ (Object),
    required: true,
  },
  /** The letters typed after `@`, in lower case, which are drawn in bold. */
  word: { type: String, default: '' },
  /** Whether this is the highlighted option. */
  selected: { type: Boolean, default: false },
});

/**
 * The events the option emits: `pick` when it is pressed, and `select` when the pointer moves over it.
 *
 * @type {{(e: 'pick'): void, (e: 'select'): void}}
 */
const emit = defineEmits(['pick', 'select']);

const { parts } = useTextMatches();
</script>

<template>
  <Button
    :aria-selected="props.selected"
    class="markdown-editor-mention"
    role="option"
    tabindex="-1"
    unstyled
    @click="emit('pick')"
    @mousemove="emit('select')"
  >
    <Flex align="center" gap="small" tag="span">
      <Avatar :handle="member.handle" :ring="false" aria-hidden="true" />
      <Flex align="baseline" class="markdown-editor-mention-words" gap="small" tag="span">
        <HighlightedText :parts="parts(member.name, word)" class="markdown-editor-mention-name" />
        <HighlightedText
          v-if="member.handle !== member.name"
          :parts="[{ text: '@' }, ...parts(member.handle, word)]"
          class="markdown-editor-mention-handle"
        />
      </Flex>
      <Badge v-if="member.isAgent" class="markdown-editor-mention-agent">Agent</Badge>
    </Flex>
  </Button>
</template>

<style scoped>
.markdown-editor-mention {
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: var(--space-1-5) calc(var(--space-2) + var(--space-0-5));
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  line-height: 1.25;
  text-align: left;
  color: var(--text);
  cursor: pointer;
}
.markdown-editor-mention[aria-selected='true'] {
  background: var(--hover);
}
.markdown-editor-mention-words {
  flex: 1;
  min-width: 0;
}
.markdown-editor-mention-name {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.markdown-editor-mention-handle {
  flex: none;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
.markdown-editor-mention[aria-selected='true'] .markdown-editor-mention-agent {
  background: var(--surface);
}
@media (max-width: 760px) {
  .markdown-editor-mention {
    min-height: 44px;
  }
}
</style>
