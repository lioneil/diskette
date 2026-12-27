import { defineAsyncComponent, ref, watch } from 'vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Loads the Settings dialog the first time it is opened, which keeps it out of the first load. A load that fails closes
 * Settings and says so, so the board's keys are not left off behind a dialog that never appears; opening it again tries
 * again.
 *
 * @returns {{
 *   SettingsModal: import('vue').Component,
 *   isWanted: import('vue').Ref<boolean>,
 * }} The dialog, and whether to render it: true once Settings has been opened.
 */
export const useSettingsModalLoad = () => {
  const { isOpen, close } = useSettingsModal();
  const { toast } = useToast();
  const isWanted = ref(false);
  watch(isOpen, (open) => {
    if (open) isWanted.value = true;
  });

  const SettingsModal = defineAsyncComponent({
    loader: () => import('@/components/settings/SettingsModal.vue'),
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
