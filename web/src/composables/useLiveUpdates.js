import { ref } from 'vue';
import { openEvents } from '@/api/events.js';
import { useBoard } from './useBoard.js';
import { useDebounce } from './useDebounce.js';
import { useSprints } from './useSprints.js';

// What a live event means for the views on screen.
function dispatch(event, openCode) {
  return {
    reloadBoard: true,
    refetchTicket: openCode != null && event.code === openCode,
  };
}

// One event stream for the whole app, shared by every caller. isConnected is false while it is down.
const isConnected = ref(true);
// Counters the views watch: refreshed rises when the open ticket should be fetched again, pulse
// when any change arrived. lastEvent is the latest event, which an open edit compares with the hash it began from.
const refreshed = ref(0);
const pulse = ref(0);
const lastEvent = ref(null);

const AWAY = 30000;

let source = null;
let started = false;
let wasDown = false;
let awaySince = 0;
let openCode = () => null;

const { load } = useBoard();
const { reloadSprints } = useSprints();

// A drag holds the board's reloads: replacing the lanes while SortableJS has moved the dragged card into another one
// would leave Vue patching a page it no longer matches. The reloads asked for meanwhile run once, on release.
let held = false;
let missed = null;

function loadBoard(options) {
  if (!held) {
    load(options);
    return;
  }
  missed = { fresh: missed?.fresh === true || options?.fresh === true };
}

function hold() {
  held = true;
}

function release() {
  held = false;
  const options = missed;
  missed = null;
  if (options) load(options);
}

const reloadBoard = useDebounce(() => loadBoard(), 150);
const reloadSprintList = useDebounce(() => reloadSprints(), 150);

function reloadAll() {
  loadBoard({ fresh: true });
  reloadSprints();
  if (openCode()) refreshed.value++;
}

function onEvent(event) {
  const act = dispatch(event, openCode());
  lastEvent.value = event;
  pulse.value++;
  if (act.reloadBoard) reloadBoard();
  reloadSprintList();
  if (act.refetchTicket) refreshed.value++;
}

function connect() {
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
}

// A browser tab that sat in the background may have missed events.
function onVisibility() {
  if (document.visibilityState === 'hidden') awaySince = Date.now();
  else back();
}

function back() {
  if (awaySince && Date.now() - awaySince >= AWAY) reloadAll();
  awaySince = 0;
}

// Opens the stream once. openCodeFn returns the code of the ticket on screen, or nothing.
function start(openCodeFn) {
  if (started) return;
  started = true;
  openCode = openCodeFn || openCode;
  connect();
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('blur', () => {
    awaySince = Date.now();
  });
  window.addEventListener('focus', back);
}

// Opens a fresh stream now and loads what it may have missed.
function retry() {
  wasDown = true;
  connect();
}

export function useLiveUpdates() {
  return { start, retry, hold, release, isConnected, refreshed, pulse, lastEvent };
}
