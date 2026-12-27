import { defineAsyncComponent, ref, watch } from 'vue';
import SettingsModalLoading from '@/components/settings/SettingsModalLoading.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Loads the Settings dialog the first time it is opened, which keeps it out of the first load. Escape closes Settings
 * while the dialog loads. A load that fails closes Settings and says so, so the board's keys are not left off behind a
 * dialog that never appears; opening it again tries again.
 *
 * @returns {{
 *   SettingsModal: import('vue').Component,
 *   isWanted: import('vue').Ref<boolean>,
 * }} The dialog, and whether to render it: true while Settings is open, and from then on once the dialog has loaded.
 */
export const useSettingsModalLoad = () => {
  const { isOpen, close } = useSettingsModal();
  const { toast } = useToast();
  const isWanted = ref(false);
  let isLoaded = false;
  // A dialog closed before it has loaded is dropped, and the Escape listener that stands in for it goes too.
  watch(isOpen, (open) => {
    isWanted.value = open || isLoaded;
  });

  const SettingsModal = defineAsyncComponent({
    loader: async () => {
      const dialog = await import('@/components/settings/SettingsModal.vue');
      isLoaded = true;
      return dialog;
    },
    // Drawn at once, so Escape works however long the load takes.
    loadingComponent: SettingsModalLoading,
    delay: 0,
    onError: (error, retry, fail) => {
      isWanted.value = false;
      if (isOpen.value) {
        close();
        toast('Settings did not load. Reload the page and try again.', 'warning', { long: true });
      }
      fail();
    },
  });

  return { SettingsModal, isWanted };
};
