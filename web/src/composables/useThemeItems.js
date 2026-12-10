import { computed } from 'vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSave from '@/components/icons/IconSave.vue';
import IconSun from '@/components/icons/IconSun.vue';
import { useTheme } from '@/composables/useTheme.js';

/** @type {{ key: 'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark', label: string, icon: import('vue').Component }[]} */
const themes = [
  { key: 'system', label: 'System', icon: IconMonitor },
  { key: 'light', label: 'Light', icon: IconSun },
  { key: 'dark', label: 'Dark', icon: IconMoon },
  { key: 'retro-light', label: 'Retro Light', icon: IconSave },
  { key: 'retro-dark', label: 'Retro Dark', icon: IconSave },
];

/**
 * Lists the themes as the items of a menu, each with its icon, and names the one in use.
 *
 * @returns {{
 *   items: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   current: import('vue').ComputedRef<{ key: string, label: string, icon: import('vue').Component }>,
 * }} The menu items, with the theme in use checked, and the theme in use.
 */
export const useThemeItems = () => {
  const { theme } = useTheme();
  const items = computed(() => themes.map((t) => ({ ...t, checked: theme.value === t.key })));
  const current = computed(() => themes.find((t) => t.key === theme.value) ?? themes[0]);
  return { items, current };
};
