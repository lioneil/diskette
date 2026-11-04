import { computed, toValue } from 'vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconListOrdered from '@/components/icons/IconListOrdered.vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import { useClipboard } from '@/composables/useClipboard.js';

// Each kind's icon; any other kind reads as a plain file.
const ICONS = { spec: IconNotebookPen, plan: IconListOrdered };

/**
 * How a ticket's document is named and reached: its kind as a title, its file name, its icon, the address the board
 * serves the file at, and a copy of its path. The document row and the document drawer's header share it.
 *
 * @param {import('vue').MaybeRefOrGetter<{ kind: string, path: string }>} doc - The document.
 * @returns {{
 *   kind: import('vue').ComputedRef<string>,
 *   fileName: import('vue').ComputedRef<string>,
 *   icon: import('vue').ComputedRef<object>,
 *   fileUrl: import('vue').ComputedRef<string>,
 *   copyPath: () => Promise<boolean>,
 * }} The document's names, icon, address and copy.
 */
export const useDocumentLabel = (doc) => {
  const { copyPath: copyFilePath } = useClipboard();
  const kind = computed(() => {
    const k = toValue(doc).kind;
    return k.charAt(0).toUpperCase() + k.slice(1);
  });
  const fileName = computed(() => toValue(doc).path.split('/').pop());
  const icon = computed(() => ICONS[toValue(doc).kind] || IconFileText);
  const fileUrl = computed(() => `/files/${toValue(doc).path.split('/').map(encodeURIComponent).join('/')}`);
  const copyPath = () => copyFilePath(toValue(doc).path);
  return { kind, fileName, icon, fileUrl, copyPath };
};
