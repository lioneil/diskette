import { useMarkdownEditorParts } from '@/composables/useMarkdownEditorParts.js';

/**
 * Provides the Visual and Markdown tabs of the Markdown editor, with the arrows moving between them.
 *
 * @param {import('vue').ComputedRef<globalThis.HTMLElement | undefined>} root - The element around the tabs.
 * @returns {{
 *   tab: import('vue').Ref<string>,
 *   setTab: (name: string) => Promise<void>,
 *   onKeydown: (e: globalThis.KeyboardEvent) => Promise<void>,
 * }} The open tab, the function that switches to a tab and puts the cursor in its text, and the keydown handler of the
 *   tabs.
 */
export const useMarkdownEditorTabs = (root) => {
  const { tab, setTab } = useMarkdownEditorParts();

  // An arrow switches to the other tab and keeps the focus on the tabs.
  const onKeydown = async (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!e.target.matches('[role="tab"]')) return;
    e.preventDefault();
    e.stopPropagation();
    await setTab(e.target.dataset.tab === 'visual' ? 'markdown' : 'visual', false);
    /** @type {globalThis.HTMLElement | null} */ (
      root.value.querySelector('[role="tab"][aria-selected="true"]')
    )?.focus();
  };

  return { tab, setTab, onKeydown };
};
