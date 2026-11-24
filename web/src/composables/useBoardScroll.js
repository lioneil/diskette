import { nextTick, onMounted, onScopeDispose, watch } from 'vue';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * Moves the board: the wheel glides it sideways and the arrow keys step between cards. While a ticket is open the
 * board and the sidebar sit under a scrim and are inert (the shell sets that), so Tab and clicks reach only the
 * panel. When it closes, focus goes to the card of the ticket it shows, or when that ticket has no card, to the card
 * it opened on, or when neither has a card, to the first card. Cards in a collapsed lane are hidden and never take
 * focus.
 *
 * @param {import('vue').Ref} board - The board's scrolling element.
 * @returns {{
 *   onKeydown: (e: globalThis.KeyboardEvent) => void,
 *   focusBoard: () => Promise<void>,
 * }} The keydown handler that moves between cards: up and down within a column, left and right to the neighboring
 *   column that has cards; and the function that, after the next tick, focuses the first card in an open lane, or the
 *   toolbar's search (its field while open, otherwise its button) when no card shows.
 */
export const useBoardScroll = (board) => {
  const { code } = useTicketRoute();

  const OPEN_LANES = '[data-kanban-column]:not([data-collapsed])';

  const focusCard = (c) => {
    const card = /** @type {HTMLElement | null} */ (
      board.value?.querySelector(`${OPEN_LANES} [data-card="${CSS.escape(c)}"]`)
    );
    card?.focus({ preventScroll: true });
    return Boolean(card);
  };

  // The toolbar's search is found inside the board's own page. While its field is open the button is hidden and cannot
  // take focus, so the field is the one to focus then.
  const searchOf = () => {
    const page = board.value?.closest('main');
    return page?.querySelector('[data-open] input') ?? page?.querySelector('[data-component="SearchHeaderButton"]');
  };

  const focusBoard = async () => {
    await nextTick();
    /** @type {HTMLElement | null | undefined} */ (
      board.value?.querySelector(`${OPEN_LANES} [data-card]`) ?? searchOf()
    )?.focus();
  };

  // The ticket the drawer opened on: its card takes focus when the drawer closes on a ticket that has no card.
  let opened = code.value;

  watch(code, (c, prev) => {
    if (c && !prev) opened = c;
    if (c || !prev) return;
    const at = document.activeElement;
    if (!at || at === document.body || at.closest('[data-drawer="ticket"]')) {
      nextTick(
        () =>
          focusCard(prev) ||
          focusCard(opened) ||
          /** @type {HTMLElement | null} */ (board.value?.querySelector(`${OPEN_LANES} [data-card]`))?.focus(),
      );
    }
  });

  // A plain wheel over the board's empty space scrolls it sideways; inside a column it scrolls that
  // column as usual, and Shift+wheel is left to the browser, which already scrolls sideways. Wheel
  // ticks add to a target that the board eases toward each frame, so quick ticks glide instead of
  // stepping, and a new tick mid-glide extends the target rather than restarting it.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wheelTarget = null;
  let frame = 0;

  const glide = () => {
    const el = board.value;
    if (!el || wheelTarget === null) return;
    const diff = wheelTarget - el.scrollLeft;
    if (Math.abs(diff) <= 1) {
      el.scrollLeft = wheelTarget;
      wheelTarget = null;
      return;
    }
    // at least a pixel a frame, since the browser rounds smaller steps away
    el.scrollLeft += Math.sign(diff) * Math.max(1, Math.abs(diff) * 0.2);
    frame = requestAnimationFrame(glide);
  };

  const onWheel = (e) => {
    const el = board.value;
    if (e.shiftKey || e.ctrlKey || e.target.closest('[data-kanban-column]')) return;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const unit = { 1: 16, 2: el.clientWidth }[e.deltaMode] ?? 1;
    e.preventDefault();
    if (reduceMotion.matches) {
      el.scrollLeft += e.deltaY * unit;
      return;
    }
    const start = wheelTarget === null;
    const max = el.scrollWidth - el.clientWidth;
    wheelTarget = Math.max(0, Math.min(max, (start ? el.scrollLeft : wheelTarget) + e.deltaY * unit));
    if (start) frame = requestAnimationFrame(glide);
  };

  // Arrow keys move between cards: up and down within a column, left and right to the neighboring
  // column that has cards, landing on the same row or the last card there.
  const onKeydown = (e) => {
    const card = e.target.closest?.('[data-card]');
    if (!card || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const col = card.closest('[data-kanban-column]');
    const cards = [...col.querySelectorAll('[data-card]')];
    const idx = cards.indexOf(card);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      cards[idx + (e.key === 'ArrowUp' ? -1 : 1)]?.focus();
      return;
    }
    const cols = [...board.value.querySelectorAll('[data-kanban-column]:not([data-collapsed])')].filter((c) =>
      c.querySelector('[data-card]'),
    );
    const target = cols[cols.indexOf(col) + (e.key === 'ArrowLeft' ? -1 : 1)];
    if (!target) return;
    const next = target.querySelectorAll('[data-card]');
    next[Math.min(idx, next.length - 1)].focus();
  };

  onMounted(() => {
    board.value.addEventListener('wheel', onWheel, { passive: false });
  });
  onScopeDispose(() => {
    board.value?.removeEventListener('wheel', onWheel);
    cancelAnimationFrame(frame);
  });

  return { onKeydown, focusBoard };
};
