import { computed, ref, watch } from 'vue';
import IconBold from '@/components/icons/IconBold.vue';
import IconCode from '@/components/icons/IconCode.vue';
import IconHeading2 from '@/components/icons/IconHeading2.vue';
import IconHeading3 from '@/components/icons/IconHeading3.vue';
import IconImage from '@/components/icons/IconImage.vue';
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
import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';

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
    { name: 'image', label: 'Insert image', icon: IconImage },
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
/** @type {Record<string, [string, object?]>} */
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

/**
 * Provides the Markdown editor's toolbar: which formats are on, which tools can run, and the one button Tab reaches,
 * with the arrows, Home and End moving along the rest.
 *
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} root - The toolbar's element.
 * @returns {{
 *   tools: { name: string, label: string, icon: import('vue').Component }[][],
 *   stop: import('vue').ComputedRef<string>,
 *   isLinkOpen: import('vue').Ref<boolean>,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 *   showTool: (e: globalThis.FocusEvent) => void,
 *   run: (name: string) => void,
 *   isActive: (name: string) => boolean | undefined,
 *   canRun: (name: string) => boolean,
 * }} The toolbar's groups, the one button Tab reaches, whether the link box is open, the keydown handler that moves
 *   along the buttons, the focusin handler that scrolls a focused tool into view, the function that runs a toolbar
 *   command, whether a format is on (undefined for a tool that is not a toggle), and whether a tool can run.
 */
export const useMarkdownEditorToolbar = (root) => {
  const { editor, tab, isReadonly, link, images } = useMarkdownEditorParts();
  const tools = images.isOffered ? TOOLS : TOOLS.map((group) => group.filter((tool) => tool.name !== 'image'));
  const pressed = ref({});
  const able = ref({});
  const current = ref(NAMES[0]);

  const canRun = (name) => (name === 'image' ? images.isAttachable.value : able.value[name] === true);

  // The one toolbar button Tab reaches: the last one used, or the first that works.
  const stop = computed(() => (canRun(current.value) ? current.value : NAMES.find((n) => canRun(n)) || ''));

  const refresh = () => {
    const visual = tab.value === 'visual' && editor.value !== null;
    pressed.value = Object.fromEntries(
      Object.entries(PRESSED).map(([name, args]) => [name, visual && editor.value.isActive(...args)]),
    );
    able.value = Object.fromEntries(
      // The image tool works on both tabs, so canRun reads it from the images.
      NAMES.filter((name) => name !== 'image').map((name) => [
        name,
        visual && (name === 'link' || COMMANDS[name](editor.value.can().chain()).run()),
      ]),
    );
  };

  watch(tab, refresh);
  // TipTap drops these listeners when it is destroyed.
  watch(
    editor,
    (mounted) => {
      mounted?.on('transaction', refresh);
      mounted?.on('selectionUpdate', refresh);
      refresh();
    },
    { flush: 'sync' },
  );

  const isActive = (name) => (name in PRESSED ? pressed.value[name] === true : undefined);

  const run = (name) => {
    if (isReadonly() || !canRun(name)) return;
    if (name !== 'image' && (!editor.value || tab.value !== 'visual')) return;
    current.value = name;
    if (name === 'image') images.pick();
    else if (name === 'link') link.toggle();
    else COMMANDS[name](editor.value.chain().focus()).run();
  };

  // The browser leaves a focused tool that is partly past the toolbar's edge where it is, so this scrolls it into view.
  const showTool = (e) => e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  const onKeydown = (e) => {
    const tool = ROVING.includes(e.key) && e.target.closest?.('.markdown-editor-toolbar-tool');
    if (!tool) return;
    e.preventDefault();
    e.stopPropagation();
    const tools = [...root.value.querySelectorAll(".markdown-editor-toolbar-tool:not([aria-disabled='true'])")];
    const i = tools.indexOf(tool);
    const edges = { Home: tools[0], End: tools.at(-1) };
    const next = edges[e.key] ?? tools[(i + (e.key === 'ArrowRight' ? 1 : -1) + tools.length) % tools.length];
    current.value = next.dataset.tool;
    next.focus();
  };

  return { tools, stop, isLinkOpen: link.isOpen, onKeydown, showTool, run, isActive, canRun };
};
