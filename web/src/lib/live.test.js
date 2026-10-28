import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, dispatch } from './live.js'

const ev = (kind, code) => ({ kind, code, hash: 'h' })

describe('dispatch', () => {
  it('reloads the board for every kind', () => {
    for (const kind of ['added', 'updated', 'removed', 'moved']) {
      expect(dispatch(ev(kind, 'ABC-0001'), null).reloadBoard).toBe(true)
    }
  })

  it('refetches the open ticket when it changed', () => {
    expect(dispatch(ev('updated', 'ABC-0001'), 'ABC-0001')).toEqual({ reloadBoard: true, refetchTicket: true })
  })

  it('leaves the open ticket alone when another one changed', () => {
    expect(dispatch(ev('updated', 'ABC-0002'), 'ABC-0001').refetchTicket).toBe(false)
    expect(dispatch(ev('updated', 'ABC-0002'), null).refetchTicket).toBe(false)
  })

  it('refetches when the open ticket was removed, so the drawer can show not found', () => {
    expect(dispatch(ev('removed', 'ABC-0001'), 'ABC-0001').refetchTicket).toBe(true)
  })
})

describe('debounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('collapses calls inside the window into one, with the last arguments', () => {
    const fn = vi.fn()
    const d = debounce(fn, 150)
    d(1)
    vi.advanceTimersByTime(50)
    d(2)
    vi.advanceTimersByTime(50)
    d(3)
    vi.advanceTimersByTime(149)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(3)
  })
})
