import { onScopeDispose, ref, watch } from 'vue';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useTicketActivity } from '@/composables/useTicketActivity.js';

const LEAST = 3;

/**
 * Provides the headings of the Markdown shown in the element scroller returns, with the one in view marked. The outline
 * is grouped by the file the headings come from: the ticket, each document, the comments together, or the wiki page.
 * A wiki's footer is left out.
 *
 * @param {() => globalThis.HTMLElement | null | undefined} scroller - Returns the element that holds the Markdown and
 *   scrolls.
 * @returns {{
 *   headings: import('vue').Ref<Array<{ text: string, level: number }>>,
 *   groups: import('vue').Ref<Array<{ label: string, file: string, items: number[] }>>,
 *   active: import('vue').Ref<number>,
 *   LEAST: number,
 *   go: (n: number) => void,
 * }} The headings, each with its text and level, the headings grouped by the file they come from, each group with its
 *   label, its file name and the indexes of its headings, the index of the heading in view (-1 when there is none), the
 *   fewest headings worth showing an outline for, and the function that scrolls to the heading at an index, opening the
 *   document that holds it when it is closed and expanding the drawer section that holds it when it is collapsed and choosing the Comments tab for a heading in a comment.
 */
export const useOutline = (scroller) => {
  const headings = ref([]);
  const groups = ref([]);
  const active = ref(-1);
  let els = [];
  let observer = null;
  let frame = 0;

  const name = (h) => (h.closest('.markdown')?.dataset.path || '').split('/').pop();

  const source = (h) => {
    const doc = h.closest('[data-kind]');
    if (doc) return { label: doc.dataset.kind.charAt(0).toUpperCase() + doc.dataset.kind.slice(1), file: name(h) };
    if (h.closest('[data-component="TicketComments"]')) return { label: 'Comments', file: '' };
    if (h.closest('[data-component="WikiPage"]')) return { label: 'Page', file: name(h) };
    return { label: 'Ticket', file: name(h) };
  };

  const { isCollapsed, expand } = useDrawerCollapse();
  const { tab, choose } = useTicketActivity();

  // The drawer section a heading is in, when its content is hidden and has no layout: the viewer collapsed it, or it is
  // the comments while the History tab is chosen.
  const hiddenSection = (h) => {
    const section = h.closest('[data-section]')?.dataset.section;
    return section && (isCollapsed(section) || (section === 'comments' && tab.value !== 'comments')) ? section : '';
  };

  const closed = (h) => !!h.closest('details:not([open])') || !!hiddenSection(h);

  // The heading in view is the last shown one whose top has passed the top of the scroller.
  const track = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const top = scroller()?.getBoundingClientRect().top ?? 0;
      let at = els.length ? 0 : -1;
      els.forEach((h, n) => {
        if (!closed(h) && h.getBoundingClientRect().top - top <= 24) at = n;
      });
      active.value = at;
    });
  };

  const scan = () => {
    const el = scroller();
    const found = el ? [...el.querySelectorAll('.markdown :is(h1, h2, h3)')] : [];
    // The footer repeats on every page, so its headings say nothing about the page being read.
    els = found.filter((h) => !h.closest('[data-component="WikiFooter"]'));
    headings.value = els.map((h) => ({ text: h.textContent.trim(), level: Number(h.tagName[1]) }));
    const out = [];
    els.forEach((h, n) => {
      const s = source(h);
      const last = out[out.length - 1];
      if (last && last.label === s.label && last.file === s.file) last.items.push(n);
      else out.push({ ...s, items: [n] });
    });
    groups.value = out;
    track();
  };

  // A heading in a closed document or a collapsed section is laid out only once it opens, so the scroll waits a frame.
  const go = (n) => {
    const h = els[n];
    if (!h) return;
    const section = hiddenSection(h);
    if (section === 'comments') choose(section);
    else if (section) expand(section);
    const doc = closed(h) ? h.closest('details') : null;
    if (doc) doc.open = true;
    requestAnimationFrame(() => h.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };

  watch(
    scroller,
    (el, old) => {
      observer?.disconnect();
      old?.removeEventListener('scroll', track);
      if (!el) return;
      // Documents open, close and load, and a live refresh repaints the text, so the headings are read again on any change.
      observer = new MutationObserver(scan);
      observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
      el.addEventListener('scroll', track, { passive: true });
      scan();
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    observer?.disconnect();
    scroller()?.removeEventListener('scroll', track);
    cancelAnimationFrame(frame);
  });

  return { headings, groups, active, LEAST, go };
};
