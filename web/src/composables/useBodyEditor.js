import { computed, nextTick, onScopeDispose, ref, watch } from 'vue';
import IconBold from '@/components/icons/IconBold.vue';
import IconCode from '@/components/icons/IconCode.vue';
import IconHeading2 from '@/components/icons/IconHeading2.vue';
import IconHeading3 from '@/components/icons/IconHeading3.vue';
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
import IconUndo2 from '@/components/icons/IconUndo2.vue';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useEditSession } from '@/composables/useEditSession.js';
import { useMeta } from '@/composables/useMeta.js';

// The toolbar's groups, in the order they show: text, blocks, insert and history.
const TOOLS = [
  [
    { name: 'bold', label: 'Bold', icon: IconBold },
    { name: 'italic', label: 'Italic', icon: IconItalic },
    { name: 'strike', label: 'Strikethrough', icon: IconStrikethrough },
    { name: 'code', label: 'Inline code', icon: IconCode },
  ],
  [
    { name: 'h2', label: 'Heading 2', icon: IconHeading2 },
    { name: 'h3', label: 'Heading 3', icon: IconHeading3 },
    { name: 'bullets', label: 'Bulleted list', icon: IconList },
    { name: 'numbers', label: 'Numbered list', icon: IconListOrdered },
    { name: 'tasks', label: 'Task list', icon: IconListTodo },
    { name: 'quote', label: 'Quote', icon: IconTextQuote },
    { name: 'codeBlock', label: 'Code block', icon: IconSquareCode },
  ],
  [
    { name: 'link', label: 'Link', icon: IconLink },
    { name: 'table', label: 'Table', icon: IconTable },
    { name: 'rule', label: 'Divider', icon: IconMinus },
  ],
  [
    { name: 'undo', label: 'Undo', icon: IconUndo2 },
    { name: 'redo', label: 'Redo', icon: IconRedo2 },
  ],
];

const COMMANDS = {
  bold: (c) => c.toggleBold(),
  italic: (c) => c.toggleItalic(),
  strike: (c) => c.toggleStrike(),
  code: (c) => c.toggleCode(),
  h2: (c) => c.toggleHeading({ level: 2 }),
  h3: (c) => c.toggleHeading({ level: 3 }),
  bullets: (c) => c.toggleBulletList(),
  numbers: (c) => c.toggleOrderedList(),
  tasks: (c) => c.toggleTaskList(),
  quote: (c) => c.toggleBlockquote(),
  codeBlock: (c) => c.toggleCodeBlock(),
  rule: (c) => c.setHorizontalRule(),
  table: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }),
  undo: (c) => c.undo(),
  redo: (c) => c.redo(),
};

// The tools that switch a format on and off, and what the editor reports while it is on.
const PRESSED = {
  bold: ['bold'],
  italic: ['italic'],
  strike: ['strike'],
  code: ['code'],
  h2: ['heading', { level: 2 }],
  h3: ['heading', { level: 3 }],
  bullets: ['bulletList'],
  numbers: ['orderedList'],
  tasks: ['taskList'],
  quote: ['blockquote'],
  codeBlock: ['codeBlock'],
  link: ['link'],
};

const NAMES = TOOLS.flat().map((t) => t.name);
const ROVING = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

// The Markdown source's least height in px when there is no view to match.
const SOURCE_HEIGHT = 180;

const trimEnd = (text) => text.replace(/\s+$/, '');

/**
 * Provides the edit of the open ticket's description: TipTap on the Visual tab and the source on the Markdown tab.
 * Only `save` saves.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the ticket the drawer shows.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @param {object} elements - The elements the editor works in.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | null>} elements.area - The element around the description,
 *   the element of a component.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | null>} elements.mount - The element TipTap mounts in, the
 *   element of a component.
 * @param {import('vue').Ref<globalThis.HTMLElement | null>} elements.scroller - The drawer body, whose scroll position
 *   is kept when the editor opens.
 * @returns {{
 *   isEditing: import('vue').Ref<boolean>,
 *   tab: import('vue').Ref<string>,
 *   isMarkdownNeeded: import('vue').Ref<boolean>,
 *   draft: import('vue').Ref<string>,
 *   sourceMinHeight: import('vue').Ref<string>,
 *   session: ReturnType<typeof import('@/composables/useEditSession.js').useEditSession>,
 *   tools: { name: string, label: string, icon: import('vue').Component }[][],
 *   stop: import('vue').ComputedRef<string>,
 *   isLinkOpen: import('vue').Ref<boolean>,
 *   linkHref: import('vue').Ref<string>,
 *   linkError: import('vue').Ref<string>,
 *   hasLink: import('vue').Ref<boolean>,
 *   open: () => Promise<void>,
 *   edit: () => void,
 *   click: (e: globalThis.MouseEvent) => void,
 *   setTab: (name: string, refocus?: boolean) => Promise<void>,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 *   showTool: (e: globalThis.FocusEvent) => void,
 *   run: (name: string) => void,
 *   isActive: (name: string) => boolean | undefined,
 *   canRun: (name: string) => boolean,
 *   save: () => Promise<void>,
 *   discard: () => Promise<void>,
 *   keep: () => Promise<void>,
 *   take: () => void,
 *   copy: () => Promise<void>,
 *   reload: () => Promise<void>,
 *   applyLink: () => void,
 *   removeLink: () => void,
 *   closeLink: (refocus?: boolean) => void,
 * }} Whether the editor is open, the open tab ('visual' or 'markdown'), whether the text needs the Markdown tab to
 *   keep its fidelity, the Markdown source, the least height of the Markdown source as a CSS length, the edit session, the toolbar's groups, the one toolbar button Tab
 *   reaches, whether the link form is open, its address and its error, whether the selection is a link, the function
 *   that opens the editor, the description key that opens it or puts the cursor back in it, the click handler that
 *   opens it unless the click follows a link or ends a selection, the function that switches tab, the keydown handler
 *   that runs before the editor sees a key (Ctrl+Enter saves, Escape discards, arrows rove the toolbar), the focusin
 *   handler that scrolls a focused tool into view, the function that runs a toolbar command, whether a format is on (undefined for a tool that is not a toggle), whether a tool
 *   can run, the function that saves, the function that discards after asking when the text changed, the function
 *   that keeps this edit over the changed file, the function that takes the file's version, the function that copies
 *   this edit and closes, the function that starts again from the version on disk, and the functions that apply,
 *   remove and close the link.
 */
export const useBodyEditor = (ticket, writes, { area, mount, scroller }) => {
  const { canWrite } = useMeta();
  const session = useEditSession(ticket, 'body', writes);

  const isEditing = ref(false);
  const tab = ref('visual');
  const isMarkdownNeeded = ref(false);
  const draft = ref('');
  const sourceMinHeight = ref(`${SOURCE_HEIGHT}px`);
  const pressed = ref({});
  const able = ref({});
  const current = ref(NAMES[0]);
  const isLinkOpen = ref(false);
  const linkHref = ref('');
  const linkError = ref('');
  const hasLink = ref(false);

  let editor = null;
  let linkAddress = null;
  // Whether the Visual tab's text changed since it was last set from draft.
  let changed = false;
  let opening = false;

  // The one toolbar button Tab reaches: the last one used, or the first that works.
  const stop = computed(() => (able.value[current.value] ? current.value : NAMES.find((n) => able.value[n]) || ''));

  const text = () => (tab.value === 'visual' && editor && changed ? editor.getMarkdown() : draft.value);
  const isChanged = () => trimEnd(text()) !== trimEnd(session.base.value.value ?? '');

  useEditGuard(session, () => isEditing.value && isChanged());

  const refresh = () => {
    const visual = tab.value === 'visual' && editor !== null;
    pressed.value = Object.fromEntries(
      Object.entries(PRESSED).map(([name, args]) => [name, visual && editor.isActive(...args)]),
    );
    able.value = Object.fromEntries(
      NAMES.map((name) => [name, visual && (name === 'link' || COMMANDS[name](editor.can().chain()).run())]),
    );
  };

  const isActive = (name) => (name in PRESSED ? pressed.value[name] === true : undefined);
  const canRun = (name) => able.value[name] === true;

  const focusText = () => {
    if (tab.value === 'visual' && editor) editor.commands.focus('start', { scrollIntoView: false });
    else area.value?.querySelector('textarea')?.focus({ preventScroll: true });
  };

  // Replaces the Visual tab's text with draft, outside the undo history.
  const fill = () => {
    editor.chain().setMeta('addToHistory', false).setContent(draft.value, { contentType: 'markdown' }).run();
    changed = false;
    refresh();
  };

  const mountEditor = async () => {
    const { useEditorKit } = await import('@/composables/useEditorKit.js');
    if (!isEditing.value || editor || !mount.value) return;
    const kit = useEditorKit();
    linkAddress = kit.linkAddress;
    editor = kit.createEditor(draft.value, mount.value);
    editor.setOptions({
      editorProps: {
        attributes: {
          class: 'markdown body-editor-prose',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': 'Description',
        },
      },
    });
    // The editor tidies a new document on its first transaction, such as adding an empty last paragraph. Running
    // one now keeps that out of the undo history and out of what counts as a change.
    editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
    editor.on('update', () => {
      changed = true;
    });
    editor.on('transaction', refresh);
    editor.on('selectionUpdate', refresh);
    changed = false;
    refresh();
  };

  const destroy = () => {
    editor?.destroy();
    editor = null;
    changed = false;
    isLinkOpen.value = false;
  };

  const open = async () => {
    if (!canWrite.value || isEditing.value || opening) return;
    opening = true;
    const top = scroller.value?.scrollTop ?? 0;
    try {
      const { useEditorKit } = await import('@/composables/useEditorKit.js');
      const body = ticket().body ?? '';
      const fit = useEditorKit().fidelity(body);
      const read = area.value?.querySelector('.body-editor-editable')?.getBoundingClientRect().height;
      sourceMinHeight.value = `${read || SOURCE_HEIGHT}px`;
      session.start();
      draft.value = body;
      isMarkdownNeeded.value = fit.isMarkdownNeeded;
      tab.value = fit.isMarkdownNeeded ? 'markdown' : 'visual';
      current.value = NAMES[0];
      isEditing.value = true;
      await nextTick();
      if (tab.value === 'visual') await mountEditor();
      else refresh();
      if (scroller.value) scroller.value.scrollTop = top;
      focusText();
    } finally {
      opening = false;
    }
  };

  const close = async () => {
    destroy();
    session.finish();
    isEditing.value = false;
    await nextTick();
    /** @type {globalThis.HTMLElement | null | undefined} */ (
      area.value?.querySelector('.body-editor-editable')
    )?.focus({
      preventScroll: true,
    });
  };

  // The description key: brings the description into view and opens its editor, or puts the cursor back in it.
  const edit = () => {
    area.value?.scrollIntoView({ block: 'nearest' });
    if (isEditing.value) focusText();
    else open();
  };

  // Switches tab and, unless refocus is false, puts the cursor in the text that opens.
  const setTab = async (name, refocus = true) => {
    if (!isEditing.value || tab.value === name) return;
    isLinkOpen.value = false;
    if (name === 'markdown') {
      const shown = mount.value?.parentElement?.getBoundingClientRect().height;
      if (shown) sourceMinHeight.value = `${shown}px`;
      if (editor && changed) draft.value = editor.getMarkdown();
      tab.value = 'markdown';
      refresh();
      await nextTick();
    } else {
      tab.value = 'visual';
      await nextTick();
      if (editor) fill();
      else await mountEditor();
    }
    if (refocus) focusText();
  };

  // A click on the description opens it, unless it follows a link or ends a selection of its text.
  const click = (e) => {
    if (e.target.closest('a') || String(window.getSelection()).trim()) return;
    open();
  };

  const save = async () => {
    if (!isEditing.value || session.state.value === 'conflict') return;
    if (!isChanged()) {
      close();
      return;
    }
    if (await session.save(text(), `Saved the description of ${ticket().code}`)) close();
  };

  const discard = async () => {
    if (!isEditing.value) return;
    if (!isChanged()) {
      close();
      return;
    }
    if (await session.confirmDiscard()) close();
  };

  const keep = async () => {
    if (await session.keepMine(text(), `Saved the description of ${ticket().code}`)) close();
  };

  const take = () => {
    session.takeTheirs();
    close();
  };

  const copy = async () => {
    if (await session.copyMine(text())) close();
  };

  const reload = async () => {
    const fresh = await session.reload(text());
    if (fresh === null) return;
    draft.value = fresh;
    if (editor) fill();
  };

  const openLink = () => {
    hasLink.value = editor.isActive('link');
    linkHref.value = hasLink.value ? editor.getAttributes('link').href || '' : '';
    linkError.value = '';
    isLinkOpen.value = true;
  };

  const closeLink = (refocus = true) => {
    isLinkOpen.value = false;
    if (refocus) editor?.commands.focus(null, { scrollIntoView: false });
  };

  const applyLink = () => {
    if (!linkHref.value.trim()) return;
    const href = linkAddress(linkHref.value);
    if (!href) {
      linkError.value = 'Use a web or email address';
      return;
    }
    const chain = editor.chain().focus();
    if (editor.isActive('link')) chain.extendMarkRange('link').setLink({ href }).run();
    else if (editor.state.selection.empty) {
      chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else chain.setLink({ href }).run();
    closeLink(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    closeLink(false);
  };

  const run = (name) => {
    if (!editor || tab.value !== 'visual' || !canRun(name)) return;
    current.value = name;
    if (name === 'link') {
      if (isLinkOpen.value) closeLink();
      else openLink();
      return;
    }
    COMMANDS[name](editor.chain().focus()).run();
  };

  // The browser leaves a focused tool that is partly past the toolbar's edge where it is, so this scrolls it into view.
  const showTool = (e) => e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  // Arrow keys, Home and End move along the toolbar's buttons, and along the Visual and Markdown tabs.
  const rove = async (e) => {
    const tool = e.target.closest('.body-editor-tool');
    if (tool) {
      const tools = [...area.value.querySelectorAll(".body-editor-tool:not([aria-disabled='true'])")];
      const i = tools.indexOf(tool);
      const edges = { Home: tools[0], End: tools.at(-1) };
      const next = edges[e.key] ?? tools[(i + (e.key === 'ArrowRight' ? 1 : -1) + tools.length) % tools.length];
      current.value = next.dataset.tool;
      next.focus();
    } else {
      await setTab(e.target.dataset.tab === 'visual' ? 'markdown' : 'visual', false);
      /** @type {globalThis.HTMLElement | null} */ (
        area.value.querySelector('[role="tab"][aria-selected="true"]')
      )?.focus();
    }
  };

  // Runs before the editor sees the key, so Ctrl+Enter saves where TipTap would add a line break.
  const onKeydown = (e) => {
    if (!isEditing.value) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      save();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (isLinkOpen.value) closeLink();
      else discard();
    } else if (ROVING.includes(e.key) && e.target.closest?.('.body-editor-tool, [role="tab"]')) {
      if (e.target.matches('[role="tab"]') && (e.key === 'Home' || e.key === 'End')) return;
      e.preventDefault();
      e.stopPropagation();
      rove(e);
    }
  };

  watch(
    () => ticket().code,
    () => {
      if (!isEditing.value) return;
      destroy();
      session.finish();
      isEditing.value = false;
    },
  );
  onScopeDispose(destroy);

  return {
    isEditing,
    tab,
    isMarkdownNeeded,
    draft,
    sourceMinHeight,
    session,
    tools: TOOLS,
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
  };
};
