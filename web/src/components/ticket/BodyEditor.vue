<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SlideGroup from '@/components/containers/SlideGroup.vue';
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import TextField from '@/components/controls/TextField.vue';
import Markdown from '@/components/document/Markdown.vue';
import MarkdownWindow from '@/components/document/MarkdownWindow.vue';
import Banner from '@/components/feedback/Banner.vue';
import IconBookOpenText from '@/components/icons/IconBookOpenText.vue';
import IconCodeXml from '@/components/icons/IconCodeXml.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useBodyEditor } from '@/composables/useBodyEditor.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useMeta } from '@/composables/useMeta.js';

// The ticket's description. Where the board may write it, a click on it opens the editor: a toolbar over TipTap on
// the Visual tab, or the source on the Markdown tab, with a notice over it when the ticket changed on disk meanwhile.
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

const PANES = [
  { name: 'visual', label: 'Visual', icon: IconBookOpenText },
  { name: 'markdown', label: 'Markdown', icon: IconCodeXml },
];

const id = useId();
const area = useComponentElement(useTemplateRef('area'));
const mount = useComponentElement(useTemplateRef('mount'));
const scroller = computed(() => props.scroller);
const { canWrite } = useMeta();
const {
  isEditing,
  tab,
  isMarkdownNeeded,
  draft,
  sourceMinHeight,
  session,
  tools,
  stop,
  isLinkOpen,
  linkHref,
  linkError,
  hasLink,
  open,
  edit,
  click,
  setTab,
  onKeydown,
  showTool,
  run,
  isActive,
  canRun,
  save,
  discard,
  keep,
  take,
  copy,
  reload,
  applyLink,
  removeLink,
  closeLink,
} = useBodyEditor(() => props.ticket, props.writes, { area, mount, scroller });

defineExpose({ edit });

const conflicted = computed(() => session.state.value === 'conflict');
</script>

<template>
  <Block ref="area" class="body-editor" @keydown.capture="onKeydown">
    <Sheet v-if="isEditing" border border-color="strong" class="body-editor-frame" rounded="control">
      <Block class="body-editor-toolbar-wrapper">
        <Sheet aria-label="Formatting" border="b" class="body-editor-toolbar" role="toolbar" @mousedown.prevent>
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
                    class="body-editor-tool"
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
              aria-label="Description editor"
              bg-color="surface-2"
              border
              class="body-editor-segment"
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
                  class="body-editor-tab"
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
          class="body-editor-link-popover"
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
        class="body-editor-pane"
        role="tabpanel"
      >
        <Block ref="mount" class="body-editor-visual" />
      </Block>
      <Block
        :id="`${id}-markdown`"
        :aria-labelledby="`${id}-tab-markdown`"
        :hidden="tab !== 'markdown'"
        class="body-editor-pane"
        role="tabpanel"
      >
        <TextArea
          v-model="draft"
          :style="{ '--text-area-min-height': sourceMinHeight }"
          aria-label="Description, Markdown source"
          auto-grow
          class="body-editor-source"
          hide-details
          size="inherit"
          spellcheck="false"
          variant="plain"
        />
      </Block>
      <ConflictNotice
        :code="ticket.code"
        :state="session.state.value"
        :theirs="session.theirs.value"
        inset
        markdown
        @copy="copy"
        @keep="keep"
        @reload="reload"
        @take="take"
      />
      <Flex class="body-editor-footer" gap="small" justify="end">
        <Button :disabled="conflicted" @click="discard">Cancel</Button>
        <Button :disabled="conflicted" color="primary" variant="solid" @click="save">Save</Button>
      </Flex>
    </Sheet>
    <Block
      v-else-if="canWrite"
      :aria-describedby="`${id}-hint`"
      class="body-editor-editable"
      tabindex="0"
      @click="click"
      @keydown.enter.self.prevent="open"
      @keydown.space.self.prevent="open"
    >
      <Markdown v-if="ticket.body?.trim()" :path="ticket.path" :root="root" :source="ticket.body" />
      <MarkdownWindow v-else>No description yet. Click to add one.</MarkdownWindow>
      <Block :id="`${id}-hint`" hidden tag="span">Click to edit</Block>
    </Block>
    <template v-else>
      <Markdown v-if="ticket.body?.trim()" :path="ticket.path" :root="root" :source="ticket.body" />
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

/* The frame fades in around the text and the toolbar slides down from its top edge: the one animated moment. */
.body-editor-frame {
  margin: 0 -11px;
  animation: body-editor-frame-in 140ms var(--ease-out);
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}
.body-editor-frame:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.14);
}
@keyframes body-editor-frame-in {
  from {
    border-color: transparent;
    box-shadow: none;
  }
}
/* A sticky top is measured inside the scroller's padding, so the toolbar backs up by that padding to pin flush under the drawer header. */
.body-editor-toolbar-wrapper {
  position: sticky;
  top: calc(-1 * var(--drawer-body-padding-top, 0px));
  z-index: 4;
}
.body-editor-toolbar {
  padding: 4px 6px;
  border-radius: calc(var(--radius-control) - 1px) calc(var(--radius-control) - 1px) 0 0;
  animation: body-editor-toolbar-enter 140ms var(--ease-out);
}
@keyframes body-editor-toolbar-enter {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
/* The frame and toolbar classes lift these above Button's own rules for the same properties. The corner and the instant
   hover keep the tools as they were. A disabled tool carries aria-disabled in place of the disabled attribute, which
   would swallow the mouse events that keep focus in the text, and stays inert because the toolbar's mousedown handler
   keeps focus and run ignores it. */
.body-editor-frame .body-editor-toolbar .body-editor-tool {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-control);
  transition-duration: var(--dur-instant);
  /* The width of SlideGroup's edge fade and the focus ring, so a focused tool scrolls clear of the fade */
  scroll-margin-inline: 36px;
}
.body-editor-segment {
  flex: none;
  margin-left: auto;
  padding: 2px;
}
.body-editor-tab {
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
.body-editor-tab:hover {
  color: var(--text);
}
.body-editor-tab[aria-selected='true'] {
  background: var(--bg);
  color: var(--text);
  box-shadow: 0 0 0 1px var(--border-strong);
}
.body-editor-tab:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 1px;
}
.body-editor-link-popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 6px;
  width: min(380px, calc(100% - 12px));
  padding: 8px;
}
.body-editor-pane[hidden] {
  display: none;
}

/* The editor's text is TipTap's own markup, inserted outside this component, so its rules reach it through :deep */
.body-editor-visual :deep(.body-editor-prose) {
  min-height: 120px;
  padding: 6px 10px 10px;
  outline: none;
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.body-editor-visual :deep(.body-editor-prose > :first-child) {
  margin-top: 0;
}
.body-editor-visual :deep(.body-editor-prose > :last-child) {
  margin-bottom: 0;
}
.body-editor-visual :deep(p),
.body-editor-visual :deep(ul),
.body-editor-visual :deep(ol),
.body-editor-visual :deep(pre) {
  margin: 0 0 10px;
}
.body-editor-visual :deep(ul),
.body-editor-visual :deep(ol) {
  padding-left: 20px;
}
.body-editor-visual :deep(li + li) {
  margin-top: 3px;
}
.body-editor-visual :deep(li > p) {
  margin: 0;
}
.body-editor-visual :deep(h1),
.body-editor-visual :deep(h2),
.body-editor-visual :deep(h3),
.body-editor-visual :deep(h4),
.body-editor-visual :deep(h5),
.body-editor-visual :deep(h6) {
  margin: 18px 0 6px;
}
.body-editor-visual :deep(h1) {
  font-size: var(--fs-title);
}
.body-editor-visual :deep(h2) {
  font-size: var(--fs-title-sm);
}
.body-editor-visual :deep(h3) {
  font-size: 17px;
}
.body-editor-visual :deep(h4),
.body-editor-visual :deep(h5),
.body-editor-visual :deep(h6) {
  font-size: var(--fs-ui);
}
.body-editor-visual :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.body-editor-visual :deep(pre) {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  overflow-x: auto;
}
.body-editor-visual :deep(pre code) {
  border: 0;
  padding: 0;
  background: none;
}
.body-editor-visual :deep(a) {
  text-underline-offset: 2px;
}
.body-editor-visual :deep(strong) {
  font-weight: 600;
}
.body-editor-visual :deep(ul[data-type='taskList']) {
  list-style: none;
  padding-left: 2px;
}
.body-editor-visual :deep(ul[data-type='taskList'] li) {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.body-editor-visual :deep(ul[data-type='taskList'] li > label) {
  margin-top: 3px;
}
.body-editor-visual :deep(ul[data-type='taskList'] li > div) {
  flex: 1;
  min-width: 0;
}
.body-editor-visual :deep(ul[data-type='taskList'] li > div > p) {
  margin: 0;
}
.body-editor-visual :deep(th > p),
.body-editor-visual :deep(td > p) {
  margin: 0;
}
/* Tiptap's table extension sets selectedCell on the cells in a selection */
.body-editor-visual :deep(.selectedCell) {
  background: var(--accent-soft);
}
/* Tables, quotes and dividers read the same in the editor as in the rendered description */
/* Tiptap wraps each table in a div, which scrolls a wide one sideways */
.body-editor-visual :deep(div:has(> table)) {
  margin: 0 0 10px;
  overflow-x: auto;
}
.body-editor-visual :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-md);
}
.body-editor-visual :deep(th),
.body-editor-visual :deep(td) {
  border: 1px solid var(--border-strong);
  padding: 4px 10px;
  text-align: left;
  overflow-wrap: break-word;
}
.body-editor-visual :deep(th) {
  background: var(--surface-2);
  white-space: nowrap;
}
.body-editor-visual :deep(blockquote) {
  margin: 0 0 10px;
  padding: 1px 0 1px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.body-editor-visual :deep(hr) {
  margin: 14px 0;
  border: 0;
  border-top: 1px solid var(--border-strong);
}
.body-editor-source {
  font-family: var(--font-mono);
  line-height: 1.55;
}
@media (min-width: 761px) {
  .body-editor-source {
    font-size: var(--fs-md);
  }
}
.body-editor-footer {
  padding: 8px 10px;
  border-top: 1px solid var(--border);
}
@media (prefers-reduced-motion: reduce) {
  .body-editor-frame,
  .body-editor-toolbar {
    animation: none;
  }
}
</style>
