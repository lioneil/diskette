import { ref } from 'vue';
import { openEvents } from '@/api/events.js';
import { useBoard } from './useBoard.js';

// What a live event means for the views on screen.
function dispatch(event, openCode) {
  return {
    reloadBoard: true,
    refetchTicket: openCode != null && event.code === openCode,
  };
}

// Trailing debounce: a burst of calls runs fn once, with the last arguments.
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

// One event stream for the whole app, shared by every caller. connected is false while it is down.
const connected = ref(true);
// Counters the views watch: refreshed rises when the open ticket should be fetched again, pulse
// when any change arrived.
const refreshed = ref(0);
const pulse = ref(0);

const AWAY = 30000;

let source = null;
let started = false;
let wasDown = false;
let awaySince = 0;
let openCode = () => null;

const { load } = useBoard();
const reloadBoard = debounce(() => load(), 150);

function reloadAll() {
  load({ fresh: true });
  if (openCode()) refreshed.value++;
}

function onEvent(event) {
  const act = dispatch(event, openCode());
  pulse.value++;
  if (act.reloadBoard) reloadBoard();
  if (act.refetchTicket) refreshed.value++;
}

function connect() {
  source?.close();
  source = openEvents(
    onEvent,
    () => {
      connected.value = true;
      if (wasDown) reloadAll();
      wasDown = false;
    },
    () => {
      connected.value = false;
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
  return { start, retry, connected, refreshed, pulse };
}
