import { computed, nextTick, onMounted, ref, watch } from 'vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconListOrdered from '@/components/icons/IconListOrdered.vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import { getFile } from '@/api/files.js';
import { useCopy } from '@/composables/useCopy.js';

// One document of a ticket, shown as a file row in a details element. It is collapsed until opened,
// and fetches the file the first time. doc returns the document, el is the details element, and
// target returns true when the route names this document, which opens it and scrolls it into view.
export function useDocumentFile(doc, el, target) {
  const { copyPath: copyFilePath } = useCopy();

  const text = ref(null);
  const failure = ref(null);
  const loading = ref(false);

  const fileName = computed(() => doc().path.split('/').pop());
  const kind = computed(() => doc().kind.charAt(0).toUpperCase() + doc().kind.slice(1));
  const icon = computed(() => ({ spec: IconNotebookPen, plan: IconListOrdered })[doc().kind] || IconFileText);
  const fileUrl = computed(() => '/files/' + doc().path.split('/').map(encodeURIComponent).join('/'));
  const copyPath = () => copyFilePath(doc().path);

  async function onToggle() {
    if (!el.value.open || text.value !== null || loading.value) return;
    loading.value = true;
    failure.value = null;
    try {
      text.value = await getFile(doc().path);
    } catch (e) {
      failure.value = e;
    } finally {
      loading.value = false;
    }
  }

  async function reveal() {
    if (!target() || !el.value) return;
    el.value.open = true;
    await nextTick();
    el.value.scrollIntoView({ block: 'nearest' });
  }

  onMounted(reveal);
  watch(target, reveal);

  return { text, failure, loading, fileName, kind, icon, fileUrl, copyPath, onToggle };
}
