<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import TextArea from '@/components/controls/TextArea.vue';
import TextField from '@/components/controls/TextField.vue';
import Markdown from '@/components/document/Markdown.vue';
import MarkdownWindow from '@/components/document/MarkdownWindow.vue';
import IconBold from '@/components/icons/IconBold.vue';
import IconCode from '@/components/icons/IconCode.vue';
import IconHash from '@/components/icons/IconHash.vue';
import IconHeading2 from '@/components/icons/IconHeading2.vue';
import IconHeading3 from '@/components/icons/IconHeading3.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconItalic from '@/components/icons/IconItalic.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconList from '@/components/icons/IconList.vue';
import IconListOrdered from '@/components/icons/IconListOrdered.vue';
import IconListTodo from '@/components/icons/IconListTodo.vue';
import IconMinus from '@/components/icons/IconMinus.vue';
import IconRedo2 from '@/components/icons/IconRedo2.vue';
import IconSquareCode from '@/components/icons/IconSquareCode.vue';
import IconStrikethrough from '@/components/icons/IconStrikethrough.vue';
import IconTable from '@/components/icons/IconTable.vue';
import IconTextQuote from '@/components/icons/IconTextQuote.vue';
import IconType from '@/components/icons/IconType.vue';
import IconUndo2 from '@/components/icons/IconUndo2.vue';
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

const ICONS = {
  bold: IconBold,
  italic: IconItalic,
  strikethrough: IconStrikethrough,
  code: IconCode,
  'heading-2': IconHeading2,
  'heading-3': IconHeading3,
  list: IconList,
  'list-ordered': IconListOrdered,
  'list-todo': IconListTodo,
  'text-quote': IconTextQuote,
  'square-code': IconSquareCode,
  link: IconLink,
  table: IconTable,
  minus: IconMinus,
  'undo-2': IconUndo2,
  'redo-2': IconRedo2,
};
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
  <div ref="area" class="kd-sec dk-bodywrap" @keydown.capture="onKeydown">
    <div v-if="isEditing" class="dk-bodyedit">
      <div class="dk-frame">
        <div class="dk-barwrap">
          <div class="dk-toolbar" role="toolbar" aria-label="Formatting">
            <div v-for="(group, i) in tools" :key="i" class="dk-grp">
              <Button
                v-for="t in group"
                :key="t.name"
                variant="bare"
                class="dk-tb"
                :class="{ active: t.name === 'link' && isActive('link') }"
                :data-tool="t.name"
                :aria-label="t.label"
                :title="t.label"
                :tabindex="t.name === stop ? 0 : -1"
                :aria-pressed="t.name === 'link' ? undefined : isActive(t.name)"
                :aria-expanded="t.name === 'link' ? isLinkOpen : undefined"
                :disabled="!canRun(t.name)"
                @mousedown.prevent
                @click="run(t.name)"
              >
                <component :is="ICONS[t.icon]" />
              </Button>
            </div>
            <div class="tablist dk-seg" role="tablist" aria-label="Description editor">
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
          <div v-if="isLinkOpen" class="dk-linkpop" data-popover="link" role="group" aria-label="Link">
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
        <div v-if="isMarkdownNeeded" class="callout dk-bar-note" role="status">
          <IconInfo />
          <span class="callout-title">Some formatting here can't be edited visually</span>
          <span class="callout-body"
            >The Markdown tab shows the source as written. The Visual tab can change how it is saved.</span
          >
        </div>
        <div
          :id="`${id}-visual`"
          class="dk-pane"
          role="tabpanel"
          :aria-labelledby="`${id}-tab-visual`"
          :hidden="tab !== 'visual'"
        >
          <div ref="mount" class="dk-pm"></div>
        </div>
        <div
          :id="`${id}-markdown`"
          class="dk-pane"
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
        <div class="dk-foot">
          <Button :disabled="conflicted" @click="discard">Cancel</Button>
          <Button variant="primary" :disabled="conflicted" @click="save">Save</Button>
        </div>
      </div>
    </div>
    <div
      v-else-if="canWrite"
      class="dk-editable"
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
.dk-bar-note {
  margin: 0;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  border-radius: 0;
  background: var(--surface);
  font-size: var(--fs-md);
}

/* The read block and the editor frame share one box (1px border, 10px side padding, 6px top padding), so the text
   stays put when the editor opens. */
.dk-editable {
  margin: -7px -11px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  cursor: text;
  transition: background var(--dur-instant) var(--ease);
}
.dk-editable:hover {
  background: var(--hover);
}
.dk-editable:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

/* Tables, quotes and dividers read the same in the rendered description and in the editor */
.dk-bodywrap :deep(.dk-md table) {
  border-collapse: collapse;
  margin: 0 0 10px;
  font-size: var(--fs-md);
}
.dk-bodywrap :deep(.dk-md th),
.dk-bodywrap :deep(.dk-md td) {
  border: 1px solid var(--border-strong);
  padding: 4px 10px;
  text-align: left;
}
.dk-bodywrap :deep(.dk-md th) {
  background: var(--surface-2);
}
.dk-bodywrap :deep(.dk-md blockquote) {
  margin: 0 0 10px;
  padding: 1px 0 1px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-dim);
}
.dk-bodywrap :deep(.dk-md hr) {
  margin: 14px 0;
  border: 0;
  border-top: 1px solid var(--border-strong);
}
.dk-bodyedit {
  outline: none;
}

/* The frame fades in around the text and the toolbar slides down from its top edge: the one animated moment. */
.dk-frame {
  margin: 0 -11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--bg);
  animation: dk-frame-in 140ms var(--ease-out);
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}
.dk-frame:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.14);
}
@keyframes dk-frame-in {
  from {
    border-color: transparent;
    box-shadow: none;
  }
}
/* A sticky top is measured inside the scroller's padding, so the toolbar backs up by that padding to pin flush under the drawer header. */
.dk-barwrap {
  position: sticky;
  top: calc(-1 * var(--drawer-body-padding-top, 0px));
  z-index: 4;
}
.dk-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  padding: 4px 6px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  border-radius: calc(var(--radius-control) - 1px) calc(var(--radius-control) - 1px) 0 0;
  animation: dk-bar-in 140ms var(--ease-out);
}
@keyframes dk-bar-in {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
.dk-grp {
  display: flex;
  gap: 2px;
}
.dk-tb {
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
.dk-tb .i {
  width: 17px;
  height: 17px;
}
.dk-tb:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text);
}
.dk-tb:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: -1px;
}
.dk-tb[aria-pressed='true'],
.dk-tb.active {
  background: var(--accent-soft);
  color: var(--accent);
}
.dk-tb:disabled {
  opacity: 0.4;
  cursor: default;
}
.dk-seg {
  margin-left: auto;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface-2);
}
.dk-seg .tab {
  padding: 3px 10px;
  border: 0;
  border-radius: 6px;
  margin: 0;
  font-size: var(--fs-sm);
}
.dk-seg .tab:hover {
  background: none;
  color: var(--text);
}
.dk-seg .tab[aria-selected='true'] {
  background: var(--bg);
  color: var(--text);
  box-shadow: 0 0 0 1px var(--border-strong);
}
.dk-seg .tab:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 1px;
}
.dk-linkpop {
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
.dk-pane[hidden] {
  display: none;
}

/* The editor's text is TipTap's own markup, inserted outside this component, so its rules reach it through :deep */
.dk-pm :deep(.ProseMirror) {
  min-height: 120px;
  padding: 6px 10px 10px;
  outline: none;
  font-size: var(--fs-ui);
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}
.dk-pm :deep(.ProseMirror > :first-child) {
  margin-top: 0;
}
.dk-pm :deep(.ProseMirror > :last-child) {
  margin-bottom: 0;
}
.dk-pm :deep(.ProseMirror p),
.dk-pm :deep(.ProseMirror ul),
.dk-pm :deep(.ProseMirror ol),
.dk-pm :deep(.ProseMirror pre) {
  margin: 0 0 10px;
}
.dk-pm :deep(.ProseMirror ul),
.dk-pm :deep(.ProseMirror ol) {
  padding-left: 20px;
}
.dk-pm :deep(.ProseMirror li + li) {
  margin-top: 3px;
}
.dk-pm :deep(.ProseMirror li > p) {
  margin: 0;
}
.dk-pm :deep(.ProseMirror h1),
.dk-pm :deep(.ProseMirror h2),
.dk-pm :deep(.ProseMirror h3),
.dk-pm :deep(.ProseMirror h4),
.dk-pm :deep(.ProseMirror h5),
.dk-pm :deep(.ProseMirror h6) {
  margin: 18px 0 6px;
}
.dk-pm :deep(.ProseMirror h1) {
  font-size: var(--fs-title);
}
.dk-pm :deep(.ProseMirror h2) {
  font-size: var(--fs-title-sm);
}
.dk-pm :deep(.ProseMirror h3) {
  font-size: 17px;
}
.dk-pm :deep(.ProseMirror h4),
.dk-pm :deep(.ProseMirror h5),
.dk-pm :deep(.ProseMirror h6) {
  font-size: var(--fs-ui);
}
.dk-pm :deep(.ProseMirror code) {
  font-family: var(--font-mono);
  font-size: 0.86em;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 4px;
}
.dk-pm :deep(.ProseMirror pre) {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  overflow-x: auto;
}
.dk-pm :deep(.ProseMirror pre code) {
  border: 0;
  padding: 0;
  background: none;
}
.dk-pm :deep(.ProseMirror a) {
  text-underline-offset: 2px;
}
.dk-pm :deep(.ProseMirror strong) {
  font-weight: 600;
}
.dk-pm :deep(.ProseMirror ul[data-type='taskList']) {
  list-style: none;
  padding-left: 2px;
}
.dk-pm :deep(.ProseMirror ul[data-type='taskList'] li) {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.dk-pm :deep(.ProseMirror ul[data-type='taskList'] li > label) {
  margin-top: 3px;
}
.dk-pm :deep(.ProseMirror ul[data-type='taskList'] li > div) {
  flex: 1;
  min-width: 0;
}
.dk-pm :deep(.ProseMirror ul[data-type='taskList'] li > div > p) {
  margin: 0;
}
.dk-pm :deep(.ProseMirror th > p),
.dk-pm :deep(.ProseMirror td > p) {
  margin: 0;
}
.dk-pm :deep(.ProseMirror .selectedCell) {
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
.dk-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 8px 10px;
  border-top: 1px solid var(--border);
}
@media (prefers-reduced-motion: reduce) {
  .dk-frame,
  .dk-toolbar {
    animation: none;
  }
}
</style>
