// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlanningMotion } from '@/composables/usePlanningMotion.js';

const tops = {};

function page() {
  document.body.innerHTML = ['A', 'B', 'C']
    .map(
      (c) => `<ul><li data-code="${c}"><div class="dk-planning-row"><button data-row="${c}"></button></div></li></ul>`,
    )
    .join('');
  for (const li of document.querySelectorAll('li[data-code]')) {
    li.getBoundingClientRect = () => ({ top: tops[li.dataset.code], height: 40 });
    li.animate = vi.fn();
    li.querySelector('[data-row]').scrollIntoView = vi.fn();
  }
}
const li = (code) => document.querySelector(`li[data-code="${code}"]`);
const rowOf = (code) => li(code).querySelector('.dk-planning-row');

function reduced(on) {
  window.matchMedia = () => ({ matches: on, addEventListener() {}, removeEventListener() {} });
}

beforeEach(() => {
  Object.assign(tops, { A: 0, B: 40, C: 80 });
  reduced(false);
  page();
});

describe('showing where a moved row went', () => {
  it('slides a row whose box moved from its old offset to none, and leaves a row that stayed', () => {
    const play = usePlanningMotion().capture();
    Object.assign(tops, { A: 80, B: 0, C: 40 });
    play('A');
    const [frames, timing] = li('A').animate.mock.calls[0];
    expect(frames).toEqual([{ transform: 'translateY(-80px)' }, { transform: 'none' }]);
    expect(timing.duration).toBeGreaterThan(0);
    expect(li('B').animate).toHaveBeenCalledWith([{ transform: 'translateY(40px)' }, { transform: 'none' }], timing);
  });

  it('reads the duration of the motion token whether it is written in seconds or milliseconds', () => {
    for (const [value, ms] of [
      ['0.22s', 220],
      ['180ms', 180],
    ]) {
      document.documentElement.style.setProperty('--dur-slow', value);
      const play = usePlanningMotion().capture();
      Object.assign(tops, { A: 40, B: 0 });
      play('A');
      expect(li('A').animate.mock.calls.at(-1)[1].duration).toBe(ms);
      Object.assign(tops, { A: 0, B: 40 });
    }
    document.documentElement.style.removeProperty('--dur-slow');
  });

  it('does not animate a row that did not move', () => {
    const play = usePlanningMotion().capture();
    Object.assign(tops, { A: 40, B: 0 });
    play('A');
    expect(li('C').animate).not.toHaveBeenCalled();
  });

  it('skips a row that is missing before or after the move', () => {
    const play = usePlanningMotion().capture();
    li('B').remove();
    document.body.insertAdjacentHTML('beforeend', '<ul><li data-code="D"></li></ul>');
    expect(() => play('B')).not.toThrow();
  });

  it('scrolls the moved row into view smoothly and highlights it', () => {
    const play = usePlanningMotion().capture();
    play('B');
    expect(li('B').querySelector('[data-row]').scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      behavior: 'smooth',
    });
    expect(rowOf('B').classList.contains('dk-planning-arrived')).toBe(true);
    expect(rowOf('A').classList.contains('dk-planning-arrived')).toBe(false);
  });

  it('removes the highlight when its animation ends and restarts it when the row moves again', () => {
    const { capture } = usePlanningMotion();
    capture()('B');
    rowOf('B').dispatchEvent(new Event('animationend'));
    expect(rowOf('B').classList.contains('dk-planning-arrived')).toBe(false);
    capture()('B');
    expect(rowOf('B').classList.contains('dk-planning-arrived')).toBe(true);
  });

  it('under reduced motion animates no row, scrolls without smoothing and still highlights', () => {
    reduced(true);
    const play = usePlanningMotion().capture();
    Object.assign(tops, { A: 80, B: 0, C: 40 });
    play('A');
    for (const c of ['A', 'B', 'C']) expect(li(c).animate).not.toHaveBeenCalled();
    expect(li('A').querySelector('[data-row]').scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      behavior: 'auto',
    });
    expect(rowOf('A').classList.contains('dk-planning-arrived')).toBe(true);
  });

  it('runs where animate and scrollIntoView are missing', () => {
    for (const el of document.querySelectorAll('li[data-code]')) {
      el.animate = undefined;
      el.querySelector('[data-row]').scrollIntoView = undefined;
    }
    const play = usePlanningMotion().capture();
    Object.assign(tops, { A: 80 });
    expect(() => play('A')).not.toThrow();
  });
});
