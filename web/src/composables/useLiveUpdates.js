import { onScopeDispose, ref } from 'vue';
import { openEvents } from '@/api/events.js';
import { useBoard } from './useBoard.js';
import { useDebounce } from './useDebounce.js';
import { useSprints } from './useSprints.js';

// What a live event means for the views on screen.
const dispatch = (event, openCode) => {
  return {
    reloadBoard: true,
    refetchTicket: openCode != null && event.code === openCode,
  };
};

// One event stream for the whole app, shared by every caller. isConnected is false while it is down.
const isConnected = ref(true);
// Counters the views watch: refreshed rises when the open ticket should be fetched again, pulse
// when any change arrived, reloaded when the board reloaded after a gap in the events. lastEvent is the latest event,
// which an open edit compares with the hash it began from. lastPage is the latest event of a wiki page, kept apart
// because a page changes nothing on the board.
const refreshed = ref(0);
const pulse = ref(0);
const reloaded = ref(0);
const lastEvent = ref(null);
/** @type {import('vue').Ref<import('@/api/events.js').Event | null>} */
const lastPage = ref(null);

const AWAY = 30000;

let source = null;
let started = false;
let wasDown = false;
let awaySince = 0;
let openCode = () => null;

const { load } = useBoard();
const { reloadSprints } = useSprints();

// A drag holds the board's reloads: replacing the lanes while SortableJS has moved the dragged card into another one
// would leave Vue patching a page it no longer matches. The reloads asked for meanwhile run once, when the last hold is
// released, so one holder's release never ends another's hold.
let holds = 0;
let missed = null;

const loadBoard = (options) => {
  if (holds === 0) {
    load(options);
    return;
  }
  missed = { fresh: missed?.fresh === true || options?.fresh === true };
};

const hold = () => {
  holds += 1;
};

const release = () => {
  holds = Math.max(0, holds - 1);
  if (holds > 0) return;
  const options = missed;
  missed = null;
  if (options) load(options);
};

const reloadBoard = useDebounce(() => loadBoard(), 150);
const reloadSprintList = useDebounce(() => reloadSprints(), 150);

const reloadAll = () => {
  loadBoard({ fresh: true });
  reloadSprints();
  reloaded.value++;
  if (openCode()) refreshed.value++;
};

const onEvent = (event) => {
  if (event.page !== undefined) {
    lastPage.value = event;
    return;
  }
  const act = dispatch(event, openCode());
  lastEvent.value = event;
  pulse.value++;
  if (act.reloadBoard) reloadBoard();
  reloadSprintList();
  if (act.refetchTicket) refreshed.value++;
};

const connect = () => {
  source?.close();
  source = openEvents(
    onEvent,
    () => {
      isConnected.value = true;
      if (wasDown) reloadAll();
      wasDown = false;
    },
    () => {
      isConnected.value = false;
      wasDown = true;
    },
  );
};

const back = () => {
  if (awaySince && Date.now() - awaySince >= AWAY) reloadAll();
  awaySince = 0;
};

// A browser tab that sat in the background may have missed events.
const onVisibility = () => {
  if (document.visibilityState === 'hidden') awaySince = Date.now();
  else back();
};

// Opens the stream once. openCodeFn returns the code of the ticket on screen, or nothing.
const start = (openCodeFn) => {
  if (started) return;
  started = true;
  openCode = openCodeFn || openCode;
  connect();
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('blur', onBlur);
  window.addEventListener('focus', back);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  onScopeDispose(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', back);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    source?.close();
    started = false;
  });
};

// Opens a fresh stream now and loads what it may have missed.
const retry = () => {
  wasDown = true;
  connect();
};

/** Notes when the window lost focus, so a return after a long absence reloads what it missed. */
const onBlur = () => {
  awaySince = Date.now();
};

/**
 * Closes the stream, since a page the browser hides may be kept in its back-forward cache, where an open stream would
 * keep one of the six connections Chrome allows a host over HTTP/1.1.
 */
const onPageHide = () => source?.close();

/**
 * Opens a fresh stream and reloads when the page is shown again from the back-forward cache, since it missed the events
 * sent while it was hidden.
 */
const onPageShow = (event) => {
  if (event.persisted) retry();
};

/**
 * Provides the one event stream of the whole app, shared by every caller, and what its events mean for the views on
 * screen. The stream closes while the browser hides the page, and a page shown again from the back-forward cache opens
 * a fresh one and reloads what it missed. A drag holds the board's reloads: replacing the lanes while SortableJS has
 * moved the dragged card into another one would leave Vue patching a page it no longer matches. The reloads asked for
 * meanwhile run once, when the last hold is released. A wiki page's event sets only lastPage. Events arrive in bursts, so
 * a watcher of lastPage that needs every one of them uses `flush: 'sync'`.
 *
 * @returns {{
 *   start: (openCodeFn?: () => string | null | undefined) => void,
 *   retry: () => void,
 *   hold: () => void,
 *   release: () => void,
 *   isConnected: import('vue').Ref<boolean>,
 *   refreshed: import('vue').Ref<number>,
 *   pulse: import('vue').Ref<number>,
 *   reloaded: import('vue').Ref<number>,
 *   lastEvent: import('vue').Ref<import('@/api/events.js').Event | null>,
 *   lastPage: import('vue').Ref<import('@/api/events.js').Event | null>,
 * }} The function that opens the stream once, taking a function that returns the code of the ticket on screen, or
 *   nothing, the function that opens a fresh stream now and loads what it may have missed, the function that holds the
 *   board's reloads (each hold needs its own release), the function that ends one hold and runs the reloads held once
 *   none is left, whether the stream is up, the counter that rises when the
 *   open ticket should be fetched again, the counter that rises when any change arrived, the counter that rises when the board reloads after a gap in the
 *   events, the latest event of a ticket or a sprint, which an
 *   open edit compares with the hash it began from, and the latest event of a wiki page.
 */
export const useLiveUpdates = () => {
  return { start, retry, hold, release, isConnected, refreshed, pulse, reloaded, lastEvent, lastPage };
};
