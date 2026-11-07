<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import TextField from '@/components/controls/TextField.vue';
import Markdown from '@/components/document/Markdown.vue';
import MarkdownWindow from '@/components/document/MarkdownWindow.vue';
import IconHash from '@/components/icons/IconHash.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconType from '@/components/icons/IconType.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useBodyEditor } from '@/composables/useBodyEditor.js';
import { useMeta } from '@/composables/useMeta.js';

// The ticket's description. Where the board may write it, a click on it opens the editor: a toolbar over TipTap on
// the Visual tab, or the source on the Markdown tab, with a notice over it when the ticket changed on disk meanwhile.
const props = defineProps({
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
  root: { type: String, default: '' },
  scroller: { type: /** @type {import('vue').PropType<HTMLElement>} */ (Object), default: null },
});

const PANES = [
  { name: 'visual', label: 'Visual', icon: IconType },
  { name: 'markdown', label: 'Markdown', icon: IconHash },
];

const id = useId();
const area = useTemplateRef('area');
const mount = useTemplateRef('mount');
const scroller = computed(() => props.scroller);
const { canWrite } = useMeta();
const {
  isEditing,
  tab,
  isMarkdownNeeded,
  draft,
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
  <div ref="area" class="kd-sec body-editor" @keydown.capture="onKeydown">
    <div v-if="isEditing" class="body-editor-edit">
      <div class="body-editor-frame">
        <div class="body-editor-toolbar-wrapper">
          <div class="body-editor-toolbar" role="toolbar" aria-label="Formatting">
            <div v-for="(group, i) in tools" :key="i" class="body-editor-group">
              <Button
                v-for="t in group"
                :key="t.name"
                variant="bare"
                class="body-editor-tool"
                :class="{ active: t.name === 'link' && isActive('link') }"
                :data-tool="t.name"
                :aria-label="t.label"
                :title="t.label"
                :tabindex="t.name === stop ? 0 : -1"
                :active="t.name === 'link' ? undefined : isActive(t.name)"
                :aria-expanded="t.name === 'link' ? isLinkOpen : undefined"
                :disabled="!canRun(t.name)"
                @mousedown.prevent
                @click="run(t.name)"
              >
                <component :is="t.icon" />
              </Button>
            </div>
            <div class="tablist body-editor-segment" role="tablist" aria-label="Description editor">
              <Button
                v-for="p in PANES"
                :id="`${id}-tab-${p.name}`"
                :key="p.name"
                variant="bare"
                class="tab"
                role="tab"
                :data-tab="p.name"
                :aria-label="p.label"
                :title="p.label"
                :aria-controls="`${id}-${p.name}`"
                :aria-selected="tab === p.name"
                :tabindex="tab === p.name ? 0 : -1"
                @click="setTab(p.name)"
              >
                <component :is="p.icon" />
              </Button>
            </div>
          </div>
          <div v-if="isLinkOpen" class="body-editor-link-popover" data-popover="link" role="group" aria-label="Link">
            <TextField
              v-model="linkHref"
              :error-messages="linkError"
              hide-details="auto"
              autofocus="select"
              aria-label="Link address"
              placeholder="Paste or type an address"
              inputmode="url"
              autocomplete="off"
              spellcheck="false"
              @commit="applyLink"
              @cancel="closeLink"
            >
              <template #append>
                <Flex gap="small">
                  <Button :disabled="!hasLink" @click="removeLink">Remove link</Button>
                  <Button variant="primary" @click="applyLink">Apply</Button>
                </Flex>
              </template>
            </TextField>
          </div>
        </div>
        <div v-if="isMarkdownNeeded" class="callout body-editor-note" role="status">
          <IconInfo class="body-editor-note-icon" />
          <span class="callout-title">Some formatting here can't be edited visually</span>
          <span class="callout-body"
            >The Markdown tab shows the source as written. The Visual tab can change how it is saved.</span
          >
        </div>
        <div
          :id="`${id}-visual`"
          class="body-editor-pane"
          role="tabpanel"
          :aria-labelledby="`${id}-tab-visual`"
          :hidden="tab !== 'visual'"
        >
          <div ref="mount" class="body-editor-visual"></div>
        </div>
        <div
          :id="`${id}-markdown`"
          class="body-editor-pane"
          role="tabpanel"
          :aria-labelledby="`${id}-tab-markdown`"
          :hidden="tab !== 'markdown'"
        >
          <TextArea
            v-model="draft"
            class="body-editor-source"
            variant="plain"
            size="inherit"
            hide-details
            aria-label="Description, Markdown source"
            spellcheck="false"
          />
        </div>
        <ConflictNotice
          :code="ticket.code"
          :state="session.state.value"
          :theirs="session.theirs.value"
          inset
          markdown
          @keep="keep"
          @take="take"
          @copy="copy"
          @reload="reload"
        />
        <div class="body-editor-footer">
          <Button :disabled="conflicted" @click="discard">Cancel</Button>
          <Button variant="primary" :disabled="conflicted" @click="save">Save</Button>
        </div>
      </div>
    </div>
    <div
      v-else-if="canWrite"
      class="body-editor-editable"
      tabindex="0"
      :aria-describedby="`${id}-hint`"
      @click="click"
      @keydown.enter.self.prevent="open"
      @keydown.space.self.prevent="open"
    >
      <Markdown v-if="ticket.body?.trim()" :source="ticket.body" :path="ticket.path" :root="root" />
      <MarkdownWindow v-else>No description yet. Click to add one.</MarkdownWindow>
      <span :id="`${id}-hint`" hidden>Click to edit</span>
    </div>
    <template v-else>
      <Markdown v-if="ticket.body?.trim()" :source="ticket.body" :path="ticket.path" :root="root" />
      <MarkdownWindow v-else>
        No description. Add one with <code>diskette edit {{ ticket.code }} --body</code>.
      </MarkdownWindow>
    </template>
  </div>
</template>

<style scoped>
/* The note sits under the toolbar on the toolbar's own surface, edge to edge, with a hairline below */
.body-editor-note-icon {
  font-size: 18px;
}
.body-editor-note {
  margin: 0;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  border-radius: 0;
  background: var(--surface);
  font-size: var(--fs-md);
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

/* Tables, quotes and dividers read the same in the rendered description and in the editor */
.body-editor :deep(.markdown table) {
  border-collapse: collapse;
  margin: 0 0 10px;
  font-size: var(--fs-md);
}
.body-editor :deep(.markdown th),
.body-editor :deep(.markdown td) {
  border: 1px solid var(--border-strong);
  padding: 4px 10px;
  text-align: left;
}
.body-editor :deep(.markdown th) {
  background: var(--surface-2);
}
.body-editor :deep(.markdown blockquote) {
  margin: 0 0 10px;
  padding: 1px 0 1px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.body-editor :deep(.markdown hr) {
  margin: 14px 0;
  border: 0;
  border-top: 1px solid var(--border-strong);
}
.body-editor-edit {
  outline: none;
}

/* The frame fades in around the text and the toolbar slides down from its top edge: the one animated moment. */
.body-editor-frame {
  margin: 0 -11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--surface);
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
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  padding: 4px 6px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  border-radius: calc(var(--radius-control) - 1px) calc(var(--radius-control) - 1px) 0 0;
  animation: body-editor-toolbar-enter 140ms var(--ease-out);
}
@keyframes body-editor-toolbar-enter {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
.body-editor-group {
  display: flex;
  gap: 2px;
}
.body-editor-tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  color: var(--text-dim);
  cursor: pointer;
  transition:
    background var(--dur-instant) var(--ease),
    color var(--dur-instant) var(--ease);
}
.body-editor-tool svg {
  font-size: 17px;
}
.body-editor-tool:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text);
}
.body-editor-tool:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: -1px;
}
.body-editor-tool[aria-pressed='true'],
.body-editor-tool.active {
  background: var(--accent-soft);
  color: var(--accent);
}
.body-editor-tool:disabled {
  opacity: 0.4;
  cursor: default;
}
.body-editor-segment {
  margin-left: auto;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface-2);
}
.body-editor-segment .tab {
  padding: 3px 10px;
  border: 0;
  border-radius: 6px;
  margin: 0;
  font-size: var(--fs-sm);
}
.body-editor-segment .tab:hover {
  background: none;
  color: var(--text);
}
.body-editor-segment .tab[aria-selected='true'] {
  background: var(--bg);
  color: var(--text);
  box-shadow: 0 0 0 1px var(--border-strong);
}
.body-editor-segment .tab:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 1px;
}
.body-editor-link-popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 6px;
  width: min(380px, calc(100% - 12px));
  padding: 8px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-float);
  background: var(--surface);
  box-shadow: var(--shadow-float);
}
.body-editor-pane[hidden] {
  display: none;
}

/* The editor's text is TipTap's own markup, inserted outside this component, so its rules reach it through :deep */
.body-editor-visual :deep(.ProseMirror) {
  min-height: 120px;
  padding: 6px 10px 10px;
  outline: none;
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.body-editor-visual :deep(.ProseMirror > :first-child) {
  margin-top: 0;
}
.body-editor-visual :deep(.ProseMirror > :last-child) {
  margin-bottom: 0;
}
.body-editor-visual :deep(.ProseMirror p),
.body-editor-visual :deep(.ProseMirror ul),
.body-editor-visual :deep(.ProseMirror ol),
.body-editor-visual :deep(.ProseMirror pre) {
  margin: 0 0 10px;
}
.body-editor-visual :deep(.ProseMirror ul),
.body-editor-visual :deep(.ProseMirror ol) {
  padding-left: 20px;
}
.body-editor-visual :deep(.ProseMirror li + li) {
  margin-top: 3px;
}
.body-editor-visual :deep(.ProseMirror li > p) {
  margin: 0;
}
.body-editor-visual :deep(.ProseMirror h1),
.body-editor-visual :deep(.ProseMirror h2),
.body-editor-visual :deep(.ProseMirror h3),
.body-editor-visual :deep(.ProseMirror h4),
.body-editor-visual :deep(.ProseMirror h5),
.body-editor-visual :deep(.ProseMirror h6) {
  margin: 18px 0 6px;
}
.body-editor-visual :deep(.ProseMirror h1) {
  font-size: var(--fs-title);
}
.body-editor-visual :deep(.ProseMirror h2) {
  font-size: var(--fs-title-sm);
}
.body-editor-visual :deep(.ProseMirror h3) {
  font-size: 17px;
}
.body-editor-visual :deep(.ProseMirror h4),
.body-editor-visual :deep(.ProseMirror h5),
.body-editor-visual :deep(.ProseMirror h6) {
  font-size: var(--fs-ui);
}
.body-editor-visual :deep(.ProseMirror code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.body-editor-visual :deep(.ProseMirror pre) {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  overflow-x: auto;
}
.body-editor-visual :deep(.ProseMirror pre code) {
  border: 0;
  padding: 0;
  background: none;
}
.body-editor-visual :deep(.ProseMirror a) {
  text-underline-offset: 2px;
}
.body-editor-visual :deep(.ProseMirror strong) {
  font-weight: 600;
}
.body-editor-visual :deep(.ProseMirror ul[data-type='taskList']) {
  list-style: none;
  padding-left: 2px;
}
.body-editor-visual :deep(.ProseMirror ul[data-type='taskList'] li) {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.body-editor-visual :deep(.ProseMirror ul[data-type='taskList'] li > label) {
  margin-top: 3px;
}
.body-editor-visual :deep(.ProseMirror ul[data-type='taskList'] li > div) {
  flex: 1;
  min-width: 0;
}
.body-editor-visual :deep(.ProseMirror ul[data-type='taskList'] li > div > p) {
  margin: 0;
}
.body-editor-visual :deep(.ProseMirror th > p),
.body-editor-visual :deep(.ProseMirror td > p) {
  margin: 0;
}
.body-editor-visual :deep(.ProseMirror .selectedCell) {
  background: var(--accent-soft);
}
.body-editor-source {
  --text-area-min-height: 180px;
  font-family: var(--font-mono);
  line-height: 1.55;
}
@media (min-width: 761px) {
  .body-editor-source {
    font-size: var(--fs-md);
  }
}
.body-editor-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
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
