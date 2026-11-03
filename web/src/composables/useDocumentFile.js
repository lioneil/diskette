import { nextTick, ref, toValue, watch } from 'vue';
import { getFile } from '@/api/files.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/**
 * The text of the document the document drawer shows. It loads when the document changes, from the top, and again in
 * place when a live update says the ticket changed on disk, keeping the scroll position, and keeping the text on
 * screen when that reload fails. A drawer the reader opened puts the focus on its heading once it is on the page.
 *
 * @param {import('vue').MaybeRefOrGetter<{ kind: string, path: string }>} doc - The document.
 * @param {object} els - The drawer's parts.
 * @param {import('vue').Ref<HTMLElement | null>} els.body - The element that scrolls the document.
 * @param {import('vue').Ref<HTMLElement | null>} els.title - The heading that names it.
 * @param {import('vue').MaybeRefOrGetter<boolean>} els.focus - Whether to focus the heading when the drawer mounts.
 * @returns {{
 *   text: import('vue').Ref<string | null>,
 *   failure: import('vue').Ref<object | null>,
 *   isLoading: import('vue').Ref<boolean>,
 * }} The text once loaded, why the first load failed, and whether it is loading.
 */
export const useDocumentFile = (doc, { body, title, focus }) => {
  const text = ref(null);
  const failure = ref(null);
  const isLoading = ref(false);
  let turn = 0;

  // A first load shows the skeleton and any failure; a reload keeps what is shown until the new text arrives. An
  // answer that a newer load overtook is dropped.
  const load = async (again) => {
    const mine = ++turn;
    const top = body.value?.scrollTop ?? 0;
    if (!again) {
      text.value = null;
      failure.value = null;
      isLoading.value = true;
    }
    try {
      const got = await getFile(toValue(doc).path);
      if (mine !== turn) return;
      text.value = got;
      failure.value = null;
      if (!again) return;
      await nextTick();
      if (body.value) body.value.scrollTop = top;
    } catch (e) {
      if (mine === turn && !again) failure.value = e;
    } finally {
      if (mine === turn) isLoading.value = false;
    }
  };

  watch(
    () => toValue(doc).path,
    () => {
      if (body.value) body.value.scrollTop = 0;
      load(false);
    },
    { immediate: true },
  );

  const { refreshed } = useLiveUpdates();
  watch(refreshed, () => load(true));

  if (toValue(focus)) nextTick(() => title.value?.focus({ preventScroll: true }));

  return { text, failure, isLoading };
};
