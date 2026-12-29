import { defineAsyncComponent, effectScope, ref, shallowRef, watch } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';
import { useToast } from '@/composables/useToast.js';

// Whether the dialog is rendered, which it stays once it has been asked for, so its closing animation plays.
const isWanted = ref(false);
/** @type {import('vue').ShallowRef<{ name: string } | null>} The name a link asked the dialog to open with. */
const asked = shallowRef(null);

const request = (name) => {
  asked.value = { name };
  isWanted.value = true;
};

const WikiNewPageModal = defineAsyncComponent({
  loader: () => import('@/components/wiki/WikiNewPageModal.vue'),
  onError: (error, retry, fail) => {
    const overlay = useOverlay();
    isWanted.value = false;
    asked.value = null;
    if (overlay.active.value === 'wiki-page') overlay.close();
    useToast().toast('The New page dialog did not load. Reload the page and try again.', 'warning', { long: true });
    fail();
  },
});

/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Renders the dialog once its overlay is open, which the New page button and the N key do. */
const wire = () => {
  watch(useOverlay().active, (name) => {
    if (name === 'wiki-page') isWanted.value = true;
  });
};

/**
 * Loads the New page dialog the first time it is opened, which keeps it out of the first load. The dialog can then open
 * on any view.
 *
 * @param {(name: string) => void} [open] - Given by the dialog itself: it is called with the name of each request, the
 *   one made before the dialog had loaded included.
 * @returns {{
 *   WikiNewPageModal: import('vue').Component,
 *   isWanted: import('vue').Ref<boolean>,
 *   request: (name: string) => void,
 * }} The dialog, whether to render it, and the function that asks it to open with a name.
 */
export const useWikiNewPageLoad = (open) => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  if (open) {
    watch(
      asked,
      (value) => {
        if (value) open(value.name);
      },
      { immediate: true },
    );
  }
  return { WikiNewPageModal, isWanted, request };
};
