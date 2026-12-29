import { computed, watch } from 'vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useNewVersion } from '@/composables/useNewVersion.js';

const COMMAND = 'diskette self-update';
const RELEASES = 'https://github.com/lioneil/diskette/releases/tag';

/**
 * Provides what the New version category shows and does: the two versions, the address of the release notes and the
 * copy of the update command. Showing the category marks the news as read, for a later release too.
 *
 * @returns {{
 *   version: import('vue').ComputedRef<string>,
 *   newerVersion: import('vue').ComputedRef<string>,
 *   command: string,
 *   notesHref: import('vue').ComputedRef<string>,
 *   copyCommand: () => Promise<boolean>,
 * }} The running version, the newer release's, the update command, the address of that release's notes, and the
 *   function that copies the command, resolving to whether the clipboard took it.
 */
export const useSettingsNewVersionSection = () => {
  const { version, newerVersion, markRead } = useNewVersion();
  const { copy } = useClipboard();
  watch(newerVersion, markRead, { immediate: true });

  const notesHref = computed(() => `${RELEASES}/v${newerVersion.value}`);
  const copyCommand = () => copy(COMMAND, 'Command copied');

  return { version, newerVersion, command: COMMAND, notesHref, copyCommand };
};
