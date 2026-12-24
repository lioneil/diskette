import { computed } from 'vue';
import { useRouter } from 'vue-router';
import IconBookOpenText from '@/components/icons/IconBookOpenText.vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconListTodo from '@/components/icons/IconListTodo.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconSettings from '@/components/icons/IconSettings.vue';
import IconSun from '@/components/icons/IconSun.vue';
import IconTable from '@/components/icons/IconTable.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useTheme } from '@/composables/useTheme.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Provides the palette's commands, where a kbd key of 'mod' is the platform's command key.
 *
 * @returns {{
 *   commands: import('vue').ComputedRef<{ label: string, icon: import('vue').Component, kbd?: string[], run: () => void }[]>,
 * }} The commands, each with its label, its icon, the keys that run it when it has any, and the function that runs it.
 */
export const useCommands = () => {
  const router = useRouter();
  const { code, isOpen } = useTicketRoute();
  const { setTheme } = useTheme();
  const { copyTicketLink } = useClipboard();
  const { toast } = useToast();
  const { close } = useOverlay();
  const { open: openSettings } = useSettingsModal();
  const { open: openShortcuts } = useShortcutsModal();
  const { toggle: toggleSide } = useSidebar();
  const { canWrite } = useMeta();
  const { view } = useCurrentView();
  const { open: planSprint } = useSprintDialog();
  const { isUsingSprints } = useSprintsSetting();

  // A command that changes the page closes the palette and gives focus back to where it was.
  const then = (fn) => {
    return () => {
      close();
      fn();
    };
  };

  const pickTheme = (name, said) => {
    return then(() => {
      setTheme(name);
      toast(said, 'info');
    });
  };

  const commands = computed(() => {
    const list = [
      {
        label: 'Go to the board',
        icon: IconColumns3,
        kbd: ['G', 'then', 'B'],
        run: () => {
          close({ restore: false });
          router.push('/board');
        },
      },
      ...(isUsingSprints.value
        ? [
            {
              label: 'Go to Planning',
              icon: IconListTodo,
              kbd: ['G', 'then', 'P'],
              run: () => {
                close({ restore: false });
                router.push('/planning');
              },
            },
          ]
        : []),
      {
        label: 'Go to Tickets',
        icon: IconTable,
        kbd: ['G', 'then', 'T'],
        run: () => {
          close({ restore: false });
          router.push('/tickets');
        },
      },
      {
        label: 'Go to the wiki',
        icon: IconBookOpenText,
        kbd: ['G', 'then', 'W'],
        run: () => {
          close({ restore: false });
          router.push('/wiki');
        },
      },
      { label: 'Open settings', icon: IconSettings, kbd: ['mod', ','], run: () => openSettings() },
      { label: 'Theme: follow the system', icon: IconMonitor, run: pickTheme('system', 'Theme follows the system') },
      { label: 'Theme: light', icon: IconSun, run: pickTheme('light', 'Light theme') },
      { label: 'Theme: dark', icon: IconMoon, run: pickTheme('dark', 'Dark theme') },
      { label: 'Show keyboard shortcuts', icon: IconKeyboard, kbd: ['?'], run: () => openShortcuts() },
      { label: 'Toggle the sidebar', icon: IconPanelLeft, kbd: ['['], run: then(toggleSide) },
    ];
    if (isOpen.value) {
      list.push({
        label: 'Copy a link to this ticket',
        icon: IconLink,
        run: then(() => copyTicketLink(code.value)),
      });
    }
    if (view.value === 'planning' && canWrite.value) {
      list.push({ label: 'Plan a sprint', icon: IconPlus, kbd: ['N'], run: () => planSprint() });
    }
    return list;
  });

  return { commands };
};
