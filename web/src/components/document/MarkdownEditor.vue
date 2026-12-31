<script setup>
import { useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import MarkdownEditorDrop from '@/components/document/MarkdownEditorDrop.vue';
import MarkdownEditorImage from '@/components/document/MarkdownEditorImage.vue';
import MarkdownEditorLink from '@/components/document/MarkdownEditorLink.vue';
import MarkdownEditorMentions from '@/components/document/MarkdownEditorMentions.vue';
import MarkdownEditorPicker from '@/components/document/MarkdownEditorPicker.vue';
import MarkdownEditorSending from '@/components/document/MarkdownEditorSending.vue';
import MarkdownEditorTabs from '@/components/document/MarkdownEditorTabs.vue';
import MarkdownEditorToolbar from '@/components/document/MarkdownEditorToolbar.vue';
import MarkdownEditorWikiLinks from '@/components/document/MarkdownEditorWikiLinks.vue';
import Banner from '@/components/feedback/Banner.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useMarkdownEditor } from '@/composables/useMarkdownEditor.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

// The frame of a Markdown editor: a toolbar over TipTap on the Visual tab, or the source on the Markdown tab, and the
// Cancel and main buttons under a slot for a notice.
const props = defineProps({
  ...makeDisabledProps(),
  /** The Markdown the editor opens with, read once; `fill` replaces it. */
  source: { type: String, required: true },
  /** The name of the text being edited, which also names the tabs and the source field. */
  ariaLabel: { type: String, required: true },
  /** The project-relative path of the file the text is in, which a relative link is made from. */
  path: { type: String, default: '' },
  /** Shown while the text is empty. */
  placeholder: { type: String, default: '' },
  /** The main button's text. */
  action: { type: String, default: 'Save' },
  /** Whether the text takes no typing, as while it is being sent. The focus and the cursor stay. */
  readonly: { type: Boolean, default: false },
  /** Whether the main button is off while the text is blank. */
  required: { type: Boolean, default: false },
  /** The least height of the Visual tab's text, as a CSS length. */
  minHeight: { type: String, default: '120px' },
  /** The least height of the Markdown source in px when the editor opens on it. */
  sourceHeight: { type: Number, default: 180 },
  /** Where the text's images come from; without it a source is loaded as written. */
  images: {
    type: /** @type {import('vue').PropType<import('@/composables/useMarkdownEditorImages.js').EditorImages>} */ (
      Object
    ),
    default: null,
  },
  /** Whether the toolbar pins to the top of the scroller while the text scrolls by. */
  stickyToolbar: { type: Boolean, default: true },
  /** Whether the notice and the buttons pin to the bottom of the scroller while the text scrolls by. */
  stickyFooter: { type: Boolean, default: false },
  /** Whether the main button and Ctrl+Enter are off while Cancel stays on. */
  saveDisabled: { type: Boolean, default: false },
});

/**
 * The events the editor emits: `save` with the text, from the main button or Ctrl+Enter, and `cancel`, from Cancel or
 * Escape. `disabled` turns off both buttons and Ctrl+Enter; Escape still cancels. The `notice` slot is told whether an
 * image is being sent.
 *
 * @type {{(e: 'save', text: string): void, (e: 'cancel'): void}}
 */
const emit = defineEmits(['save', 'cancel']);

const id = useId();
const area = useComponentElement(useTemplateRef('area'));
const mount = useComponentElement(useTemplateRef('mount'));
const {
  tab,
  isMarkdownNeeded,
  draft,
  sourceMinHeight,
  isSaveOff,
  isOffered,
  isSending,
  images: shownImages,
  failure,
  onPaste,
  onDragover,
  onDragleave,
  onDrop,
  onKeydown,
  save,
  focus,
  text,
  isChanged,
  fill,
  keepImages,
} = useMarkdownEditor(
  props,
  { area, mount },
  (value) => emit('save', value),
  () => emit('cancel'),
);

defineExpose({ focus, text, isChanged, fill, keepImages });
</script>

<template>
  <Sheet
    ref="area"
    border
    border-color="strong"
    class="markdown-editor"
    rounded="control"
    @dragleave.capture="onDragleave"
    @dragover.capture="onDragover"
    @drop.capture="onDrop"
    @keydown.capture="onKeydown"
    @paste.capture="onPaste"
  >
    <Block :class="['markdown-editor-pinned', { 'markdown-editor-pinned-sticky': stickyToolbar }]">
      <MarkdownEditorToolbar>
        <MarkdownEditorTabs :aria-label="`${ariaLabel} editor`" :id-prefix="id" />
      </MarkdownEditorToolbar>
      <MarkdownEditorLink />
    </Block>
    <Banner
      v-if="isMarkdownNeeded"
      body="The Markdown tab shows the source as written. The Visual tab can change how it is saved."
      color="info"
      inset
      role="status"
      title="Some formatting here can't be edited visually"
    >
      <template #icon>
        <IconInfo size="large" />
      </template>
    </Banner>
    <Block
      :id="`${id}-visual`"
      :aria-labelledby="`${id}-tab-visual`"
      :hidden="tab !== 'visual'"
      class="markdown-editor-pane"
      role="tabpanel"
    >
      <Block
        ref="mount"
        :style="{
          '--markdown-editor-min-height': minHeight,
          '--markdown-editor-placeholder': placeholder ? JSON.stringify(placeholder) : null,
        }"
        class="markdown-editor-visual"
      />
    </Block>
    <Block
      :id="`${id}-markdown`"
      :aria-labelledby="`${id}-tab-markdown`"
      :hidden="tab !== 'markdown'"
      class="markdown-editor-pane"
      role="tabpanel"
    >
      <TextArea
        v-model="draft"
        :aria-label="`${ariaLabel}, Markdown source`"
        :placeholder="placeholder || undefined"
        :readonly="readonly"
        :style="{ '--text-area-min-height': sourceMinHeight }"
        auto-grow
        class="markdown-editor-source"
        hide-details
        size="inherit"
        spellcheck="false"
        variant="plain"
      />
    </Block>
    <MarkdownEditorMentions />
    <MarkdownEditorWikiLinks />
    <MarkdownEditorSending v-if="isOffered" />
    <MarkdownEditorImage v-for="image in shownImages" :key="image.key" :image="image" />
    <component :is="stickyFooter ? Sheet : Block" :class="{ 'markdown-editor-pinned-bottom': stickyFooter }">
      <slot :is-sending="isSending" name="notice" />
      <Banner
        v-if="failure"
        :body="failure.reason"
        :title="failure.title"
        color="error"
        inset
        location="bottom"
        role="status"
      >
        <template #icon>
          <IconTriangleAlert size="large" />
        </template>
      </Banner>
      <Flex class="markdown-editor-footer" gap="small" justify="end">
        <Button :disabled="disabled" @click="emit('cancel')">Cancel</Button>
        <Button :disabled="isSaveOff" color="primary" variant="solid" @click="save">{{ action }}</Button>
      </Flex>
    </component>
    <MarkdownEditorPicker v-if="isOffered" />
    <MarkdownEditorDrop v-if="isOffered" />
  </Sheet>
</template>

<style scoped>
/* The frame fades in around the text and the toolbar slides down from its top edge: the one animated moment. */
.markdown-editor {
  position: relative;
  animation: markdown-editor-frame-in 140ms var(--ease-out);
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}
.markdown-editor:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.14);
}
@keyframes markdown-editor-frame-in {
  from {
    border-color: transparent;
    box-shadow: none;
  }
}
/* The wrapper is positioned either way, so the link box opens under the toolbar. */
.markdown-editor-pinned {
  position: relative;
  z-index: 4;
}
/* A sticky top is measured inside the scroller's padding, so the toolbar backs up by that padding to pin flush under the drawer header. */
.markdown-editor-pinned-sticky {
  position: sticky;
  top: calc(-1 * var(--drawer-body-padding-top, 0px));
}
/* Under the toolbar's layer, so the link box still draws over it */
.markdown-editor-pinned-bottom {
  position: sticky;
  bottom: 0;
  z-index: 3;
  border-radius: 0 0 var(--radius-control) var(--radius-control);
}
.markdown-editor-pane[hidden] {
  display: none;
}

/* The editor's text is TipTap's own markup, inserted outside this component, so its rules reach it through :deep */
.markdown-editor-visual :deep(.markdown-editor-prose) {
  min-height: var(--markdown-editor-min-height);
  padding: 6px 10px 10px;
  outline: none;
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.markdown-editor-visual :deep(.markdown-editor-prose > :first-child) {
  margin-top: 0;
}
.markdown-editor-visual :deep(.markdown-editor-prose > :last-child) {
  margin-bottom: 0;
}
.markdown-editor-visual :deep(p),
.markdown-editor-visual :deep(ul),
.markdown-editor-visual :deep(ol),
.markdown-editor-visual :deep(pre) {
  margin: 0 0 10px;
}
.markdown-editor-visual :deep(ul),
.markdown-editor-visual :deep(ol) {
  padding-left: 20px;
}
.markdown-editor-visual :deep(li + li) {
  margin-top: 3px;
}
.markdown-editor-visual :deep(li > p) {
  margin: 0;
}
.markdown-editor-visual :deep(h1),
.markdown-editor-visual :deep(h2),
.markdown-editor-visual :deep(h3),
.markdown-editor-visual :deep(h4),
.markdown-editor-visual :deep(h5),
.markdown-editor-visual :deep(h6) {
  margin: 18px 0 6px;
}
.markdown-editor-visual :deep(h1) {
  font-size: var(--fs-title);
}
.markdown-editor-visual :deep(h2) {
  font-size: var(--fs-title-sm);
}
.markdown-editor-visual :deep(h3) {
  font-size: 17px;
}
.markdown-editor-visual :deep(h4),
.markdown-editor-visual :deep(h5),
.markdown-editor-visual :deep(h6) {
  font-size: var(--fs-ui);
}
.markdown-editor-visual :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.markdown-editor-visual :deep(pre) {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  overflow-x: auto;
}
.markdown-editor-visual :deep(pre code) {
  border: 0;
  padding: 0;
  background: none;
}
.markdown-editor-visual :deep(a) {
  text-underline-offset: 2px;
}
.markdown-editor-visual :deep(strong) {
  font-weight: 600;
}
.markdown-editor-visual :deep(.markdown-editor-handle) {
  color: var(--accent);
}
.markdown-editor-visual :deep(ul[data-type='taskList']) {
  list-style: none;
  padding-left: 2px;
}
.markdown-editor-visual :deep(ul[data-type='taskList'] li) {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.markdown-editor-visual :deep(ul[data-type='taskList'] li > label) {
  margin-top: 3px;
}
.markdown-editor-visual :deep(ul[data-type='taskList'] li > div) {
  flex: 1;
  min-width: 0;
}
.markdown-editor-visual :deep(ul[data-type='taskList'] li > div > p) {
  margin: 0;
}
.markdown-editor-visual :deep(th > p),
.markdown-editor-visual :deep(td > p) {
  margin: 0;
}
/* An empty text is one paragraph holding only the break ProseMirror adds to give it a line */
.markdown-editor-visual
  :deep(.markdown-editor-prose > p:only-child:has(> br.ProseMirror-trailingBreak:only-child))::before {
  content: var(--markdown-editor-placeholder);
  float: left;
  height: 0;
  color: var(--text-dim);
  pointer-events: none;
}
/* An image reads as in the rendered Markdown, with its description under it. The element for the description comes
   first in the markup, so the column is reversed. ProseMirror also adds an img of its own to place the cursor, which
   has no source. */
.markdown-editor-visual :deep(.markdown-editor-figure) {
  display: inline-grid;
  grid-template-columns: fit-content(100%);
  justify-content: center;
  width: 100%;
  margin: 6px 0 8px;
  vertical-align: top;
}
.markdown-editor-visual :deep(.markdown-editor-figure-frame) {
  position: relative;
  order: -1;
  justify-self: center;
  max-width: 100%;
}
.markdown-editor-visual :deep(img[data-source]) {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.markdown-editor-visual :deep(.markdown-editor-prose[contenteditable='false'] img[data-source]) {
  cursor: auto;
}
.markdown-editor-visual :deep(img[data-selected]) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
/* Tiptap's table extension sets selectedCell on the cells in a selection */
.markdown-editor-visual :deep(.selectedCell) {
  background: var(--accent-soft);
}
/* Tables, quotes and dividers read the same in the editor as in the rendered Markdown */
/* Tiptap wraps each table in a div, which scrolls a wide one sideways */
.markdown-editor-visual :deep(div:has(> table)) {
  margin: 0 0 10px;
  overflow-x: auto;
}
.markdown-editor-visual :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-md);
}
.markdown-editor-visual :deep(th),
.markdown-editor-visual :deep(td) {
  border: 1px solid var(--border-strong);
  padding: 4px 10px;
  text-align: left;
  overflow-wrap: break-word;
}
.markdown-editor-visual :deep(th) {
  background: var(--surface-2);
  white-space: nowrap;
}
.markdown-editor-visual :deep(blockquote) {
  margin: 0 0 10px;
  padding: 1px 0 1px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.markdown-editor-visual :deep(hr) {
  margin: 14px 0;
  border: 0;
  border-top: 1px solid var(--border-strong);
}
.markdown-editor-source {
  font-family: var(--font-mono);
  line-height: 1.55;
}
@media (min-width: 761px) {
  .markdown-editor-source {
    font-size: var(--fs-md);
  }
}
.markdown-editor-footer {
  padding: 8px 10px;
  border-top: 1px solid var(--border);
}
@media (prefers-reduced-motion: reduce) {
  .markdown-editor {
    animation: none;
  }
}
</style>
