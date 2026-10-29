import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconKeyboard from '@/components/icons/IconKeyboard.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import IconSettings from '@/components/icons/IconSettings.vue';
import IconSun from '@/components/icons/IconSun.vue';
import { useCopy } from '@/composables/useCopy.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { useTheme } from '@/composables/useTheme.js';
import { useToast } from '@/composables/useToast.js';

// The palette's commands: { label, icon, kbd?, run }, where a kbd key of 'mod' is the platform's command key.
export function useCommands() {
  const route = useRoute();
  const router = useRouter();
  const { setTheme } = useTheme();
  const { copyTicketLink } = useCopy();
  const { toast } = useToast();
  const { close } = useOverlay();
  const { open: openSettings } = useSettingsModal();
  const { open: openShortcuts } = useShortcutsModal();
  const { toggle: toggleSide } = useSidebar();

  // The route names the open ticket. Read here directly so opening the palette does not add a second
  // watcher that records the ticket as recently opened.
  const code = computed(() => route.params.code || '');

  // A command that changes the page closes the palette and gives focus back to where it was.
  function then(fn) {
    return () => {
      close();
      fn();
    };
  }

  function pickTheme(name, said) {
    return then(() => {
      setTheme(name);
      toast(said, 'info');
    });
  }

  const commands = computed(() => {
    const list = [
      {
        label: 'Go to the board',
        icon: IconColumns3,
        run: () => {
          close({ restore: false });
          router.push('/board');
        },
      },
      { label: 'Open settings', icon: IconSettings, kbd: ['mod', ','], run: () => openSettings() },
      { label: 'Theme: follow the system', icon: IconMonitor, run: pickTheme('system', 'Theme follows the system') },
      { label: 'Theme: light', icon: IconSun, run: pickTheme('light', 'Light theme') },
      { label: 'Theme: dark', icon: IconMoon, run: pickTheme('dark', 'Dark theme') },
      { label: 'Show keyboard shortcuts', icon: IconKeyboard, kbd: ['?'], run: () => openShortcuts() },
      { label: 'Toggle the sidebar', icon: IconPanelLeft, kbd: ['['], run: then(toggleSide) },
    ];
    if (code.value) {
      list.push({
        label: 'Copy a link to this ticket',
        icon: IconLink,
        run: then(() => copyTicketLink(code.value)),
      });
    }
    return list;
  });

  return { commands };
}
