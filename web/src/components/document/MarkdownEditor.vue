<script setup>
import { useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SlideGroup from '@/components/containers/SlideGroup.vue';
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import TextField from '@/components/controls/TextField.vue';
import Banner from '@/components/feedback/Banner.vue';
import IconBookOpenText from '@/components/icons/IconBookOpenText.vue';
import IconCodeXml from '@/components/icons/IconCodeXml.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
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
  /** Whether the toolbar pins to the top of the scroller while the text scrolls by. */
  stickyToolbar: { type: Boolean, default: true },
});

/**
 * The events the editor emits: `save` with the text, from the main button or Ctrl+Enter, and `cancel`, from Cancel or
 * Escape. `disabled` turns off both buttons and Ctrl+Enter; Escape still cancels.
 *
 * @type {{(e: 'save', text: string): void, (e: 'cancel'): void}}
 */
const emit = defineEmits(['save', 'cancel']);

const PANES = [
  { name: 'visual', label: 'Visual', icon: IconBookOpenText },
  { name: 'markdown', label: 'Markdown', icon: IconCodeXml },
];

const id = useId();
const area = useComponentElement(useTemplateRef('area'));
const mount = useComponentElement(useTemplateRef('mount'));
const {
  tab,
  isMarkdownNeeded,
  draft,
  sourceMinHeight,
  isSaveOff,
  tools,
  stop,
  isLinkOpen,
  linkHref,
  linkError,
  hasLink,
  setTab,
  onKeydown,
  showTool,
  run,
  isActive,
  canRun,
  save,
  applyLink,
  removeLink,
  closeLink,
  focus,
  text,
  isChanged,
  fill,
} = useMarkdownEditor(
  props,
  { area, mount },
  (value) => emit('save', value),
  () => emit('cancel'),
);

defineExpose({ focus, text, isChanged, fill });
</script>

<template>
  <Sheet ref="area" border border-color="strong" class="markdown-editor" rounded="control" @keydown.capture="onKeydown">
    <Block :class="['markdown-editor-toolbar-wrapper', { 'markdown-editor-toolbar-wrapper-sticky': stickyToolbar }]">
      <Sheet aria-label="Formatting" border="b" class="markdown-editor-toolbar" role="toolbar" @mousedown.prevent>
        <Flex align="center" gap="default">
          <SlideGroup @focusin="showTool">
            <Flex align="center" gap="default">
              <Flex v-for="(group, i) in tools" :key="i" gap="x-small">
                <Button
                  v-for="t in group"
                  :key="t.name"
                  :active="isActive(t.name)"
                  :aria-disabled="canRun(t.name) ? undefined : 'true'"
                  :aria-expanded="t.name === 'link' ? isLinkOpen : undefined"
                  :aria-label="t.label"
                  :data-tool="t.name"
                  :tabindex="t.name === stop ? 0 : -1"
                  :title="t.label"
                  class="markdown-editor-tool"
                  icon
                  size="x-small"
                  @click="run(t.name)"
                >
                  <component :is="t.icon" size="large" />
                </Button>
              </Flex>
            </Flex>
          </SlideGroup>
          <Sheet
            :aria-label="`${ariaLabel} editor`"
            bg-color="surface-2"
            border
            class="markdown-editor-segment"
            role="tablist"
            rounded="control"
          >
            <Flex gap="x-small">
              <Button
                v-for="p in PANES"
                :id="`${id}-tab-${p.name}`"
                :key="p.name"
                :aria-controls="`${id}-${p.name}`"
                :aria-label="p.label"
                :aria-selected="tab === p.name"
                :data-tab="p.name"
                :tabindex="tab === p.name ? 0 : -1"
                :title="p.label"
                class="markdown-editor-tab"
                role="tab"
                unstyled
                @click="setTab(p.name)"
              >
                <component :is="p.icon" />
              </Button>
            </Flex>
          </Sheet>
        </Flex>
      </Sheet>
      <Sheet
        v-if="isLinkOpen"
        aria-label="Link"
        border
        border-color="strong"
        class="markdown-editor-link-popover"
        data-popover="link"
        elevation="float"
        role="group"
        rounded="float"
      >
        <TextField
          v-model="linkHref"
          :error-messages="linkError"
          aria-label="Link address"
          autocomplete="off"
          autofocus="select"
          hide-details="auto"
          inputmode="url"
          placeholder="Paste or type an address"
          spellcheck="false"
          @cancel="closeLink"
          @commit="applyLink"
        >
          <template #append>
            <Flex gap="small">
              <Button :disabled="!hasLink" @click="removeLink">Remove link</Button>
              <Button color="primary" variant="solid" @click="applyLink">Apply</Button>
            </Flex>
          </template>
        </TextField>
      </Sheet>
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
    <slot name="notice" />
    <Flex class="markdown-editor-footer" gap="small" justify="end">
      <Button :disabled="disabled" @click="emit('cancel')">Cancel</Button>
      <Button :disabled="isSaveOff" color="primary" variant="solid" @click="save">{{ action }}</Button>
    </Flex>
  </Sheet>
</template>

<style scoped>
/* The frame fades in around the text and the toolbar slides down from its top edge: the one animated moment. */
.markdown-editor {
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
.markdown-editor-toolbar-wrapper {
  position: relative;
  z-index: 4;
}
/* A sticky top is measured inside the scroller's padding, so the toolbar backs up by that padding to pin flush under the drawer header. */
.markdown-editor-toolbar-wrapper-sticky {
  position: sticky;
  top: calc(-1 * var(--drawer-body-padding-top, 0px));
}
.markdown-editor-toolbar {
  padding: 4px 6px;
  border-radius: calc(var(--radius-control) - 1px) calc(var(--radius-control) - 1px) 0 0;
  animation: markdown-editor-toolbar-enter 140ms var(--ease-out);
}
@keyframes markdown-editor-toolbar-enter {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
/* The editor and toolbar classes lift these above Button's own rules for the same properties. The corner and the instant
   hover keep the tools as they were. A disabled tool carries aria-disabled in place of the disabled attribute, which
   would swallow the mouse events that keep focus in the text, and stays inert because the toolbar's mousedown handler
   keeps focus and run ignores it. */
.markdown-editor .markdown-editor-toolbar .markdown-editor-tool {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-control);
  transition-duration: var(--dur-instant);
  /* The width of SlideGroup's edge fade and the focus ring, so a focused tool scrolls clear of the fade */
  scroll-margin-inline: 36px;
}
.markdown-editor-segment {
  flex: none;
  margin-left: auto;
  padding: 2px;
}
.markdown-editor-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-dim);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: pointer;
}
.markdown-editor-tab:hover {
  color: var(--text);
}
.markdown-editor-tab[aria-selected='true'] {
  background: var(--bg);
  color: var(--text);
  box-shadow: 0 0 0 1px var(--border-strong);
}
.markdown-editor-tab:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 1px;
}
.markdown-editor-link-popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 6px;
  width: min(380px, calc(100% - 12px));
  padding: 8px;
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
  .markdown-editor,
  .markdown-editor-toolbar {
    animation: none;
  }
}
</style>
