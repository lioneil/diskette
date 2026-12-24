import { onMounted, onScopeDispose, ref, shallowRef, useTemplateRef } from 'vue';

/**
 * Looks at the painted text of a wiki page: whether it has a heading of its own, and where under that heading the line
 * about the page goes. The text is replaced whole on each repaint, so it is looked at again every time.
 *
 * @returns {{
 *   hasHeading: import('vue').Ref<boolean>,
 *   slot: import('vue').ShallowRef<HTMLElement | null>,
 * }} Whether the text has a level-one heading, and the empty element put after that heading, null when there is none.
 *   The component's root must carry the template ref `article`.
 */
export const useWikiPageArticle = () => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const article = useTemplateRef('article');
  const hasHeading = ref(true);
  /** @type {import('vue').ShallowRef<HTMLElement | null>} */
  const slot = shallowRef(null);
  /** @type {MutationObserver | null} */
  let observer = null;

  /** Marks the text's heading as focusable and puts the slot after it, unless it is there already. */
  const look = (text) => {
    const heading = text.querySelector('h1');
    hasHeading.value = !!heading;
    if (!heading) {
      slot.value = null;
      return;
    }
    heading.tabIndex = -1;
    if (slot.value && heading.nextSibling === slot.value) return;
    const element = document.createElement('div');
    heading.after(element);
    slot.value = element;
  };

  onMounted(() => {
    const text = article.value.$el.querySelector('.markdown');
    observer = new MutationObserver(() => look(text));
    observer.observe(text, { childList: true });
    look(text);
  });
  onScopeDispose(() => observer?.disconnect());

  return { hasHeading, slot };
};
