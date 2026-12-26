import { computed, nextTick, onMounted, onScopeDispose, ref, watch } from 'vue';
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

const trimEnd = (text) => text.replace(/\s+$/, '');

/**
 * Provides the Markdown editor's behavior: TipTap on the Visual tab, the source on the Markdown tab, the toolbar and
 * the link box. It opens on mount, on the Markdown tab when the Visual tab would change how the text is saved.
 *
 * @param {object} props - The editor's props.
 * @param {string} props.source - The Markdown the editor opens with, read once.
 * @param {string} props.ariaLabel - The name of the text being edited.
 * @param {boolean} props.disabled - Whether saving is off.
 * @param {boolean} props.readonly - Whether the text takes no typing and the toolbar and the link box change nothing.
 * @param {boolean} props.required - Whether saving is off while the text is blank.
 * @param {number} props.sourceHeight - The least height of the Markdown source in px when the editor opens.
 * @param {object} elements - The elements the editor works in.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} elements.area - The editor's root element.
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} elements.mount - The element TipTap mounts in.
 * @param {(text: string) => void} onSave - Called with the text to save.
 * @param {() => void} onCancel - Called when the edit is to be dropped.
 * @returns {{
 *   tab: import('vue').Ref<string>,
 *   isMarkdownNeeded: import('vue').Ref<boolean>,
 *   draft: import('vue').Ref<string>,
 *   sourceMinHeight: import('vue').Ref<string>,
 *   isSaveOff: import('vue').ComputedRef<boolean>,
 *   tools: { name: string, label: string, icon: import('vue').Component }[][],
 *   stop: import('vue').ComputedRef<string>,
 *   isLinkOpen: import('vue').Ref<boolean>,
 *   linkHref: import('vue').Ref<string>,
 *   linkError: import('vue').Ref<string>,
 *   hasLink: import('vue').Ref<boolean>,
 *   setTab: (name: string, refocus?: boolean) => Promise<void>,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 *   showTool: (e: globalThis.FocusEvent) => void,
 *   run: (name: string) => void,
 *   isActive: (name: string) => boolean | undefined,
 *   canRun: (name: string) => boolean,
 *   save: () => void,
 *   applyLink: () => void,
 *   removeLink: () => void,
 *   closeLink: (refocus?: boolean) => void,
 *   focus: (at?: 'start' | null) => Promise<void>,
 *   text: () => string,
 *   isChanged: () => boolean,
 *   fill: (value: string) => void,
 * }} The open tab ('visual' or 'markdown'), whether the text needs the Markdown tab to keep its fidelity, the Markdown
 *   source and its least height as a CSS length, whether saving is off, the toolbar's groups, the one toolbar button
 *   Tab reaches, whether the link form is open, its address and its error, whether the selection is a link, the function
 *   that switches tab, the keydown handler that runs before the editor sees a key (Ctrl+Enter saves, Escape cancels,
 *   arrows rove the toolbar), the focusin handler that scrolls a focused tool into view, the function that runs a
 *   toolbar command, whether a format is on (undefined for a tool that is not a toggle), whether a tool can run, the
 *   function that saves unless saving is off, the functions that apply, remove and close the link, the function that
 *   puts the cursor in the text once the editor has opened (at its start, or where it was when given null), the
 *   function that gives the text, whether it differs from
 *   the text the editor was last filled with, and the function that replaces it, outside the undo history.
 */
export const useMarkdownEditor = (props, { area, mount }, onSave, onCancel) => {
  const tab = ref('visual');
  const isMarkdownNeeded = ref(false);
  const draft = ref(props.source);
  const sourceMinHeight = ref(`${props.sourceHeight}px`);
  // The Visual tab's Markdown once it has changed, followed only where a blank text turns saving off.
  /** @type {import('vue').Ref<string | null>} */
  const written = ref(null);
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
  // The text the editor was last filled with, which an edit is compared against.
  let filled = props.source;
  let opened = Promise.resolve();
  let isGone = false;

  // The one toolbar button Tab reaches: the last one used, or the first that works.
  const stop = computed(() => (able.value[current.value] ? current.value : NAMES.find((n) => able.value[n]) || ''));

  const text = () => (tab.value === 'visual' && editor && changed ? editor.getMarkdown() : draft.value);
  const isChanged = () => trimEnd(text()) !== trimEnd(filled);

  // TipTap writes an empty line kept between blocks as a non-breaking space, which is blank too.
  const isBlank = computed(() => {
    const shown = tab.value === 'visual' && written.value !== null ? written.value : draft.value;
    return !shown.replaceAll('&nbsp;', '').trim();
  });
  const isSaveOff = computed(() => props.disabled || (props.required && isBlank.value));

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

  // Puts the cursor in the text: at `at`, or where it was when that is null. The source field keeps its own.
  const focusText = (at = 'start') => {
    if (tab.value === 'visual' && editor) editor.commands.focus(at, { scrollIntoView: false });
    else area.value?.querySelector('textarea')?.focus({ preventScroll: true });
  };

  // Replaces the Visual tab's text with draft, outside the undo history.
  const fillVisual = () => {
    editor.chain().setMeta('addToHistory', false).setContent(draft.value, { contentType: 'markdown' }).run();
    changed = false;
    written.value = null;
    refresh();
  };

  const fill = (value) => {
    filled = value;
    draft.value = value;
    if (editor) fillVisual();
  };

  const mountEditor = async () => {
    const { useEditorKit } = await import('@/composables/useEditorKit.js');
    if (isGone || editor || !mount.value) return;
    const kit = useEditorKit();
    linkAddress = kit.linkAddress;
    editor = kit.createEditor(draft.value, mount.value);
    editor.setOptions({
      editorProps: {
        attributes: {
          class: 'markdown markdown-editor-prose',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': props.ariaLabel,
          // Text that takes no typing for a moment keeps the focus only as a Tab stop.
          tabindex: '0',
        },
      },
    });
    // The editor tidies a new document on its first transaction, such as adding an empty last paragraph. Running
    // one now keeps that out of the undo history and out of what counts as a change.
    editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
    editor.setEditable(!props.readonly, false);
    editor.on('update', () => {
      changed = true;
      if (props.required) written.value = editor.getMarkdown();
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
    const { useEditorKit } = await import('@/composables/useEditorKit.js');
    if (isGone) return;
    isMarkdownNeeded.value = useEditorKit().fidelity(props.source).isMarkdownNeeded;
    tab.value = isMarkdownNeeded.value ? 'markdown' : 'visual';
    await nextTick();
    if (tab.value === 'visual') await mountEditor();
    else refresh();
    focusText();
  };

  const focus = async (at) => {
    await opened;
    focusText(at);
  };

  // Switches tab and, unless refocus is false, puts the cursor in the text that opens.
  const setTab = async (name, refocus = true) => {
    if (tab.value === name) return;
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
      if (editor) fillVisual();
      else await mountEditor();
    }
    if (refocus) focusText();
  };

  const save = () => {
    if (!isSaveOff.value) onSave(text());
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
    if (props.readonly || !linkHref.value.trim()) return;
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
    if (props.readonly) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    closeLink(false);
  };

  const run = (name) => {
    if (props.readonly || !editor || tab.value !== 'visual' || !canRun(name)) return;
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
    const tool = e.target.closest('.markdown-editor-tool');
    if (tool) {
      const tools = [...area.value.querySelectorAll(".markdown-editor-tool:not([aria-disabled='true'])")];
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
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      save();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (isLinkOpen.value) closeLink();
      else onCancel();
    } else if (ROVING.includes(e.key) && e.target.closest?.('.markdown-editor-tool, [role="tab"]')) {
      if (e.target.matches('[role="tab"]') && (e.key === 'Home' || e.key === 'End')) return;
      e.preventDefault();
      e.stopPropagation();
      rove(e);
    }
  };

  watch(
    () => props.readonly,
    (isReadonly) => editor?.setEditable(!isReadonly, false),
  );

  onMounted(() => {
    opened = open();
  });
  onScopeDispose(() => {
    isGone = true;
    destroy();
  });

  return {
    tab,
    isMarkdownNeeded,
    draft,
    sourceMinHeight,
    isSaveOff,
    tools: TOOLS,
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
  };
};
