import { useMediaQuery } from '@/composables/useMediaQuery.js';

const ROWS = 'li[data-code]';
const FALLBACK_DURATION = 220;
const FALLBACK_EASING = 'cubic-bezier(0.22, 0.8, 0.3, 1)';

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// The milliseconds a duration token names, which a build may write as seconds.
const milliseconds = (value) => {
  const amount = parseFloat(value);
  if (Number.isNaN(amount)) return FALLBACK_DURATION;
  return /[^m]s$/.test(value) ? amount * 1000 : amount;
};

// The top of every planning row on the page, by ticket code.
const measure = () => {
  const tops = new Map();
  for (const li of /** @type {HTMLElement[]} */ ([...document.querySelectorAll(ROWS)])) {
    tops.set(li.dataset.code, li.getBoundingClientRect().top);
  }
  return tops;
};

// Shows the highlight on a row, restarting it when it is already running.
const highlight = (row) => {
  row.classList.remove('planning-row-arrived');
  void row.offsetWidth;
  row.classList.add('planning-row-arrived');
  row.addEventListener('animationend', () => row.classList.remove('planning-row-arrived'), { once: true });
};

/**
 * The motion that shows where a moved row went on the Planning page: every row that changed place glides from its old
 * place to its new one, the page scrolls to the moved row, and the moved row's background shows a tint that fades out.
 * Under reduced motion the rows do not glide and the scroll is instant; the tint still fades.
 *
 * @returns {{ capture: () => (code: string) => void }} `capture` measures the rows now and returns the function to call
 *   with the code of the moved ticket once the page has been redrawn in the new order.
 */
export const usePlanningMotion = () => {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');

  const capture = () => {
    const before = measure();
    return (code) => {
      const after = measure();
      const moved = document.querySelector(`li[data-code="${CSS.escape(code)}"]`);
      moved?.querySelector('[data-row]')?.scrollIntoView?.({
        block: 'nearest',
        behavior: reduced.value ? 'auto' : 'smooth',
      });
      if (!reduced.value) {
        const duration = milliseconds(token('--dur-slow'));
        const easing = token('--ease-out') || FALLBACK_EASING;
        for (const li of /** @type {HTMLElement[]} */ ([...document.querySelectorAll(ROWS)])) {
          const from = before.get(li.dataset.code);
          const to = after.get(li.dataset.code);
          if (from === undefined || to === undefined || Math.abs(from - to) < 1) continue;
          li.animate?.([{ transform: `translateY(${from - to}px)` }, { transform: 'none' }], { duration, easing });
        }
      }
      const row = moved?.querySelector('[data-planning-row]');
      if (row) highlight(row);
    };
  };

  return { capture };
};
