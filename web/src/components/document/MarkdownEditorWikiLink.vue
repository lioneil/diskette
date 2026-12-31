<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import HighlightedText from '@/components/controls/HighlightedText.vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconTicket from '@/components/icons/IconTicket.vue';
import { useTextMatches } from '@/composables/useTextMatches.js';
import { useWikiLinkSuggestions } from '@/composables/useWikiLinkSuggestions.js';

// One page or ticket in the list that opens on [[ in the Markdown editor: the icon of its kind beside its title, with
// its path or code under it.
const props = defineProps({
  /** The page or ticket the option stands for. */
  item: {
    type: /** @type {import('vue').PropType<import('@/composables/useWikiLinkSuggestions.js').Item>} */ (Object),
    required: true,
  },
  /** The letters typed after `[[`, in lower case, which are drawn in bold. */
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

const ICONS = { page: IconFileText, ticket: IconTicket };

const { parts } = useTextMatches();
const { keyOf } = useWikiLinkSuggestions();
</script>

<template>
  <Button
    :aria-selected="props.selected"
    class="markdown-editor-wiki-link"
    role="option"
    tabindex="-1"
    unstyled
    @click="emit('pick')"
    @mousemove="emit('select')"
  >
    <Flex align="start" class="markdown-editor-wiki-link-row" gap="small" tag="span">
      <component :is="ICONS[item.kind]" class="markdown-editor-wiki-link-icon" />
      <Flex class="markdown-editor-wiki-link-words" direction="column" gap="none" tag="span">
        <HighlightedText :parts="parts(item.title, word, keyOf)" class="markdown-editor-wiki-link-title" />
        <HighlightedText :parts="parts(item.detail, word, keyOf)" class="markdown-editor-wiki-link-detail" />
      </Flex>
    </Flex>
  </Button>
</template>

<style scoped>
.markdown-editor-wiki-link {
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: var(--space-1-5) calc(var(--space-2) + var(--space-0-5));
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  line-height: 1.3;
  text-align: left;
  color: var(--text);
  cursor: pointer;
}
.markdown-editor-wiki-link[aria-selected='true'] {
  background: var(--hover);
}
.markdown-editor-wiki-link-icon {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 1px;
  color: var(--text-dim);
}
.markdown-editor-wiki-link-words {
  flex: 1;
  min-width: 0;
}
.markdown-editor-wiki-link-title,
.markdown-editor-wiki-link-detail {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.markdown-editor-wiki-link-detail {
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
@media (max-width: 760px) {
  .markdown-editor-wiki-link {
    min-height: 44px;
  }
  .markdown-editor-wiki-link-row {
    align-items: center;
  }
  .markdown-editor-wiki-link-icon {
    margin-top: 0;
  }
}
</style>
