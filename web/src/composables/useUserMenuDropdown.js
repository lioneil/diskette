import { computed, nextTick } from 'vue';
import IconBrandGithub from '@/components/icons/IconBrandGithub.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import IconSettings from '@/components/icons/IconSettings.vue';
import IconSparkles from '@/components/icons/IconSparkles.vue';
import { useAboutModal } from '@/composables/useAboutModal.js';
import { useNewVersion } from '@/composables/useNewVersion.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useUserMenuIdentity } from '@/composables/useUserMenuIdentity.js';

const ITEMS = [
  { separator: true },
  { key: 'shortcuts', label: 'Keyboard shortcuts', icon: IconKeyboard, kbd: ['?'] },
  { key: 'settings', label: 'Settings', icon: IconSettings, kbd: ['Mod', ','] },
  { key: 'about', label: 'About', icon: IconInfo },
  { key: 'github', label: 'GitHub', icon: IconBrandGithub, href: 'https://github.com/lioneil/diskette' },
];

/**
 * Provides what the user menu draws and does: the viewer's handle, the accessible names that follow from it, whether
 * a newer release's news is unread, the menu's rows and the action of a picked row.
 *
 * @returns {{
 *   handle: import('vue').ComputedRef<string>,
 *   buttonLabel: import('vue').ComputedRef<string>,
 *   menuLabel: import('vue').ComputedRef<string>,
 *   isUnread: import('vue').ComputedRef<boolean>,
 *   items: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   pick: (key: string) => Promise<void>,
 * }} The handle, the two names, whether the news is unread, the rows and the pick handler.
 */
export const useUserMenuDropdown = () => {
  const { handle, name } = useUserMenuIdentity();
  const { open: openShortcuts } = useShortcutsModal();
  const { open: openSettings } = useSettingsModal();
  const { open: openAbout } = useAboutModal();
  const { newerVersion, isUnread } = useNewVersion();
  const modals = {
    news: () => openSettings('news'),
    shortcuts: openShortcuts,
    settings: openSettings,
    about: openAbout,
  };

  const buttonLabel = computed(() => {
    const label = handle.value ? `User menu, signed in as ${handle.value}` : 'User menu';
    return isUnread.value ? `${label}, new version available` : label;
  });
  const menuLabel = computed(() => {
    if (!handle.value) return 'No identity set';
    return name.value ? `Signed in as ${handle.value}, ${name.value}` : `Signed in as ${handle.value}`;
  });

  // The New version row heads the menu, under the separator that closes the identity.
  const items = computed(() => {
    if (!newerVersion.value) return ITEMS;
    const news = {
      key: 'news',
      label: 'New version',
      icon: IconSparkles,
      note: newerVersion.value,
      unread: isUnread.value,
    };
    const [separator, ...rows] = ITEMS;
    return [separator, news, ...rows];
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

  return { handle, buttonLabel, menuLabel, isUnread, items, pick };
};
