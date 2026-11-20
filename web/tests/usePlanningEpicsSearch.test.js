// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

let search;
let state;

beforeEach(async () => {
  vi.resetModules();
  state = (await import('@/composables/usePlanningEpicsSheetState.js')).usePlanningEpicsSheetState();
  search = (await import('@/composables/usePlanningEpicsSearch.js')).usePlanningEpicsSearch();
});

describe('the epics search request', () => {
  it('asks nothing and opens nothing while no card can search', () => {
    state.wide.value = false;
    expect(search.request()).toBe(false);
    expect(search.isRequested.value).toBe(false);
    expect(state.sheetOpen.value).toBe(false);
  });

  it('asks the side card while the area is wide', () => {
    search.canSearch.value = true;
    expect(search.request()).toBe(true);
    expect(state.sheetOpen.value).toBe(false);
    expect(search.take(true)).toBe(false);
    expect(search.take(false)).toBe(true);
    expect(search.take(false)).toBe(false);
  });

  it('opens the sheet and asks its card while the area is narrow', () => {
    search.canSearch.value = true;
    state.wide.value = false;
    expect(search.request()).toBe(true);
    expect(state.sheetOpen.value).toBe(true);
    expect(search.take(false)).toBe(false);
    expect(search.take(true)).toBe(true);
    expect(search.take(true)).toBe(false);
  });

  it('takes a new request after the last was taken', () => {
    search.canSearch.value = true;
    search.request();
    expect(search.take(false)).toBe(true);
    expect(search.take(false)).toBe(false);
    search.request();
    expect(search.isRequested.value).toBe(true);
    expect(search.take(false)).toBe(true);
  });
});
