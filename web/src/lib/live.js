// What a live event means for the views on screen. Pure: no DOM, no timers
// except inside debounce.

export function dispatch(event, openCode) {
  return {
    reloadBoard: true,
    refetchTicket: openCode != null && event.code === openCode,
  }
}

// Trailing debounce: a burst of calls runs fn once, with the last arguments.
export function debounce(fn, ms) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}
