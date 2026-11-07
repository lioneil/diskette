import { computed, onScopeDispose, reactive, ref, toValue, watch } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { PREFERENCES } from '@/preferences.js';

// The room kept free for the board at the window's left, and the widest window that is a phone.
const GAP = 160;
const PHONE = 760;
// Each panel's narrowest width, its width with nothing saved, and the browser storage key it is saved under.
const LIMITS = {
  ticket: { min: 360, initial: 480, key: PREFERENCES.drawerWidth },
  document: { min: 420, initial: 680, key: PREFERENCES.drawerDocument },
  margin: { min: 0, initial: 0, key: PREFERENCES.drawerMargin },
};
// How the widths glide when a document opens or closes beside the ticket.
const OPEN = { duration: 280, easing: 'var(--ease-out)' };
const CLOSE = { duration: 180, easing: 'var(--ease)' };

const clamp = (value, low, high) => Math.round(Math.max(low, Math.min(high, value)));

// The three widths for a window width. When room runs short the margin gives way first, then the document drawer
// narrows to its minimum, then the ticket drawer to its own. Below what both drawers need at their minimums, or on a
// phone, an open document covers the ticket drawer and takes no width of its own. Each panel's maximum is the room
// the other two leave, so a drag never squeezes a neighbor.
const stackLayout = (viewport, wanted, documentOpen) => {
  const room = viewport - GAP;
  const fitsBoth = viewport > PHONE && room >= LIMITS.ticket.min + LIMITS.document.min;
  const beside = documentOpen && fitsBoth;
  const ticket = clamp(wanted.ticket, LIMITS.ticket.min, room - (beside ? LIMITS.document.min : 0));
  const reading = beside ? clamp(wanted.document, LIMITS.document.min, room - ticket) : 0;
  const margin = clamp(wanted.margin, 0, room - ticket - reading);
  return {
    ticket,
    document: reading,
    margin,
    fitsBoth,
    beside,
    cover: documentOpen && !fitsBoth,
    reach: {
      ticket: Math.max(LIMITS.ticket.min, room - reading),
      document: Math.max(LIMITS.document.min, room - ticket),
    },
    max: {
      ticket: Math.max(LIMITS.ticket.min, room - reading - margin),
      document: Math.max(LIMITS.document.min, room - ticket - margin),
      margin: Math.max(0, room - ticket - reading),
    },
  };
};

// Reads a saved width, or the initial one when nothing valid is saved or storage is blocked.
const stored = ({ key, initial }) => {
  try {
    return Number(localStorage.getItem(key)) || initial;
  } catch {
    return initial;
  }
};

/**
 * @typedef {object} StackPanel
 * @property {import('vue').ComputedRef<number>} width - The width shown, in pixels.
 * @property {import('vue').ComputedRef<number>} max - The widest a drag or a key can make it: the room the others leave.
 * @property {number} min - The narrowest it can be.
 * @property {number} initial - The width with nothing saved, and the one a double click resets to.
 * @property {import('vue').Ref<boolean>} isDragging - Whether a drag is under way.
 * @property {(e: PointerEvent) => void} onDown - Starts a drag from the handle.
 * @property {(e: PointerEvent) => void} onMove - Follows the pointer while dragging.
 * @property {() => void} onUp - Ends the drag and saves the width.
 * @property {(e: KeyboardEvent) => void} onResizeKey - Steps the width with the arrows, Home and End.
 * @property {(w: number, save?: boolean) => void} setWidth - Sets the width, and saves it when asked.
 * @property {() => void} reset - Sets the initial width and saves it.
 */

/**
 * @typedef {StackPanel & { moving: import('vue').ComputedRef<boolean> }} DocumentPanel
 * The document panel also says whether its width is gliding.
 */

/**
 * The widths of the ticket drawer, the document drawer and the reading margin, which share the window right of the
 * board's gap. Each width is kept in this browser under its own key. The layout follows the window and whether a
 * document is open, and the style writes it as custom properties the drawers read.
 *
 * @param {object} options - What the stack follows.
 * @param {import('vue').MaybeRefOrGetter<string>} options.code - The code of the ticket on screen, or '' while it loads.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.open - Whether a document is open.
 * @returns {{
 *   ticket: StackPanel,
 *   document: DocumentPanel,
 *   margin: StackPanel,
 *   beside: import('vue').ComputedRef<boolean>,
 *   cover: import('vue').ComputedRef<boolean>,
 *   isAnimating: import('vue').Ref<boolean>,
 *   moving: import('vue').Ref<{ duration: number, easing: string } | null>,
 *   finalWidth: import('vue').Ref<number>,
 *   style: import('vue').ComputedRef<Record<string, string>>,
 * }} The three panels, the mode, the motion and the style that holds the widths.
 */
export const useDrawerStack = ({ code, open }) => {
  const viewport = ref(window.innerWidth);
  const wanted = reactive({
    ticket: stored(LIMITS.ticket),
    document: stored(LIMITS.document),
    margin: stored(LIMITS.margin),
  });
  const layout = computed(() => stackLayout(viewport.value, wanted, toValue(open)));
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');

  // One panel's width, its limits and its handle's listeners. Dragging the handle left widens the panel, and with
  // focus the arrow keys step it by 24 pixels, or 96 with Shift.
  const panel = (name) => {
    const { min, initial, key } = LIMITS[name];
    const width = computed(() => layout.value[name]);
    const max = computed(() => layout.value.max[name]);
    const isDragging = ref(false);
    let startX = 0;
    let startWidth = 0;

    // Keeps the width shown as the wanted one and saves it. Blocked storage keeps the width until the page closes.
    const save = () => {
      wanted[name] = width.value;
      try {
        localStorage.setItem(key, String(width.value));
      } catch {
        // Storage is unavailable, so the width lasts until the page closes.
      }
    };

    // Sets the width inside the room the other panels leave, and saves the width shown when asked.
    const setWidth = (w, saveIt = false) => {
      wanted[name] = clamp(w, min, max.value);
      if (saveIt) save();
    };

    // Sets the initial width and saves it. It may take the room the margin shows, so the margin gives way as it does
    // when a panel opens.
    const reset = () => {
      wanted[name] = clamp(initial, min, layout.value.reach[name] ?? max.value);
      save();
    };

    // Records where the drag began, so the edge stays under the pointer at the spot where it was grabbed.
    const onDown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      startX = e.clientX;
      startWidth = width.value;
      isDragging.value = true;
      document.body.classList.add('drawer-resizing');
    };

    // Widens the panel by the distance the pointer moved left of where the drag began.
    const onMove = (e) => {
      if (isDragging.value) setWidth(startWidth - (e.clientX - startX));
    };

    // Ends the drag and saves the width it reached.
    const onUp = () => {
      if (!isDragging.value) return;
      isDragging.value = false;
      document.body.classList.remove('drawer-resizing');
      setWidth(width.value, true);
    };

    // Steps the width by 24 pixels, or 96 with Shift, and jumps to an end with Home or End.
    const onResizeKey = (e) => {
      const step = e.shiftKey ? 96 : 24;
      if (e.key === 'ArrowLeft') setWidth(width.value + step, true);
      else if (e.key === 'ArrowRight') setWidth(width.value - step, true);
      else if (e.key === 'Home') setWidth(min, true);
      else if (e.key === 'End') setWidth(max.value, true);
      else return;
      e.preventDefault();
    };

    return { width, max, min, initial, isDragging, onDown, onMove, onUp, onResizeKey, setWidth, reset };
  };

  const ticket = panel('ticket');
  const documentPanel = panel('document');
  const margin = panel('margin');
  const beside = computed(() => layout.value.beside);
  const cover = computed(() => layout.value.cover);

  // A document opened or closed on the ticket already on screen animates. One that arrives or leaves with its ticket,
  // on a reload, a shared link or another ticket, takes its place at once, as every change does with reduced motion.
  // Only a window wide enough for both drawers moves the widths; a covering document leaves them alone.
  const isAnimating = ref(false);
  const moving = ref(null);
  let timer = 0;
  watch([() => toValue(code), () => toValue(open)], ([now, isOpen], [was, wasOpen]) => {
    if (isOpen === wasOpen) return;
    isAnimating.value = now !== '' && now === was && !reduced.value;
    clearTimeout(timer);
    const motion = isOpen ? OPEN : CLOSE;
    moving.value = isAnimating.value && layout.value.fitsBoth ? motion : null;
    if (!moving.value) return;
    timer = setTimeout(() => {
      moving.value = null;
    }, moving.value.duration + 40);
  });

  // The closing drawer keeps laying out its content at the width it had, while its own width glides to nothing.
  const finalWidth = ref(layout.value.document);
  watch(
    () => layout.value.document,
    (w) => {
      if (w > 0) finalWidth.value = w;
    },
  );

  const style = computed(() => ({
    '--ticket-drawer-width': `${layout.value.ticket}px`,
    '--document-drawer-width': `${layout.value.document}px`,
    '--drawer-margin': `${layout.value.margin}px`,
    ...(moving.value && {
      '--drawer-stack-duration': `${moving.value.duration}ms`,
      '--drawer-stack-easing': moving.value.easing,
    }),
  }));

  /** Keeps the layout in step with the window. */
  const onWindowResize = () => {
    viewport.value = window.innerWidth;
  };
  window.addEventListener('resize', onWindowResize);
  onScopeDispose(() => {
    window.removeEventListener('resize', onWindowResize);
    document.body.classList.remove('drawer-resizing');
    clearTimeout(timer);
  });

  // True while the widths glide, so the document drawer can hide its handles for the glide.
  const documentWithMotion = { ...documentPanel, moving: computed(() => moving.value !== null) };

  return { ticket, document: documentWithMotion, margin, beside, cover, isAnimating, moving, finalWidth, style };
};
