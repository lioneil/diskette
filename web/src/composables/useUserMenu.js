import { computed, nextTick } from 'vue';
import IconBrandGithub from '@/components/icons/IconBrandGithub.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import IconSettings from '@/components/icons/IconSettings.vue';
import { useAboutModal } from '@/composables/useAboutModal.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

const items = [
  { separator: true },
  { key: 'shortcuts', label: 'Keyboard shortcuts', icon: IconKeyboard, kbd: ['?'] },
  { key: 'settings', label: 'Settings', icon: IconSettings, kbd: ['Mod', ','] },
  { key: 'about', label: 'About', icon: IconInfo },
  { key: 'github', label: 'GitHub', icon: IconBrandGithub, href: 'https://github.com/lioneil/diskette' },
];

/**
 * Provides what the user menu draws and does: the viewer's identity, the accessible names that follow from it, the
 * menu's rows and the action of a picked row.
 *
 * @returns {{
 *   handle: import('vue').ComputedRef<string>,
 *   name: import('vue').ComputedRef<string>,
 *   buttonLabel: import('vue').ComputedRef<string>,
 *   menuLabel: import('vue').ComputedRef<string>,
 *   items: import('@/composables/useDropMenu.js').MenuItem[],
 *   pick: (key: string) => Promise<void>,
 * }} The identity, the two names, the rows and the pick handler.
 */
export const useUserMenu = () => {
  const { meta } = useMeta();
  const { open: openShortcuts } = useShortcutsModal();
  const { open: openSettings } = useSettingsModal();
  const { open: openAbout } = useAboutModal();
  const modals = { shortcuts: openShortcuts, settings: openSettings, about: openAbout };

  const handle = computed(() => meta.value?.me?.handle ?? '');
  const name = computed(() => meta.value?.me?.name ?? '');
  const buttonLabel = computed(() => (handle.value ? `User menu, signed in as ${handle.value}` : 'User menu'));
  const menuLabel = computed(() => {
    if (!handle.value) return 'No identity set';
    return name.value ? `Signed in as ${handle.value}, ${name.value}` : `Signed in as ${handle.value}`;
  });

  /**
   * Runs a picked row. The menu closes and returns focus to its button after the pick, so the modal opens then and
   * records that button. The GitHub row is a link and opens itself.
   *
   * @param {string} key - The key of the picked row.
   * @returns {Promise<void>} Resolves once the row's modal has opened.
   */
  const pick = async (key) => {
    await nextTick();
    modals[key]?.();
  };

  return { handle, name, buttonLabel, menuLabel, items, pick };
};
