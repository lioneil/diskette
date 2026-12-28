import { ref } from 'vue';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';

const TABS = ['comments', 'history'];

// The chosen tab is shared, so it stays as the drawer shows another ticket. It is not stored: a reload starts on the
// comments.
const tab = ref('comments');

/**
 * Provides the tabs of the drawer's comments and history section. Choosing a tab expands the section.
 *
 * @returns {{
 *   tab: import('vue').Ref<string>,
 *   choose: (name: string) => void,
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 * }} The chosen tab, `comments` or `history`, the function that chooses a tab, and the keydown handler of the tab list,
 *   which moves the choice and the focus with Left, Right, Home and End.
 */
export const useTicketActivity = () => {
  const { expand } = useDrawerCollapse();

  const choose = (name) => {
    tab.value = name;
    expand('comments');
  };

  const onKeydown = (e) => {
    const other = TABS[1 - TABS.indexOf(tab.value)];
    const name = { ArrowLeft: other, ArrowRight: other, Home: TABS[0], End: TABS[1] }[e.key];
    if (!name || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    choose(name);
    e.currentTarget.querySelector(`#activity-${name}`).focus();
  };

  return { tab, choose, onKeydown };
};
