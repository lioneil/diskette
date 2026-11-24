import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, reactive, ref } from 'vue';

const { route, replace } = await vi.hoisted(async () => {
  const { reactive: makeReactive } = await import('vue');
  const state = makeReactive({ path: '/tickets', query: {} });
  // A replace moves the address, as the router does.
  const fn = vi.fn(({ query }) => {
    state.query = query;
  });
  return { route: state, replace: fn };
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ replace }) }));

import { usePageUrl } from '@/composables/usePageUrl.js';

// Runs the composable in a scope, as a component's setup would, and returns its page.
const setup = (resetOn = []) => {
  const scope = effectScope();
  const page = scope.run(() => usePageUrl(resetOn));
  return { page, stop: () => scope.stop() };
};

describe('usePageUrl', () => {
  beforeEach(() => {
    replace.mockClear();
    route.path = '/tickets';
    route.query = {};
  });

  it('reads a whole page from the address', () => {
    route.query = { page: '3' };
    const { page, stop } = setup();
    expect(page.value).toBe(3);
    stop();
  });

  it.each([[undefined], ['0'], ['-2'], ['abc'], ['2.5'], ['1']])('reads %s as page 1', (value) => {
    route.query = value === undefined ? {} : { page: value };
    const { page, stop } = setup();
    expect(page.value).toBe(1);
    stop();
  });

  it('removes a page that reads as 1, keeping the other keys', async () => {
    route.query = { page: '0', x: 'y' };
    const { stop } = setup();
    expect(replace).toHaveBeenCalledWith({ path: '/tickets', query: { x: 'y' } });
    stop();
  });

  it.each([['2.5'], ['-2'], ['abc'], ['1']])('removes page=%s from the address', async (value) => {
    route.query = { page: value, x: 'y' };
    const { stop } = setup();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenLastCalledWith({ path: '/tickets', query: { x: 'y' } });
    stop();
  });

  it('removes a page that turns bad after setup', async () => {
    const { stop } = setup();
    route.query = { page: '0', x: 'y' };
    await nextTick();
    expect(replace).toHaveBeenLastCalledWith({ path: '/tickets', query: { x: 'y' } });
    stop();
  });

  it('writes a page with replace', () => {
    const { page, stop } = setup();
    page.value = 4;
    expect(replace).toHaveBeenCalledWith({ path: '/tickets', query: { page: '4' } });
    stop();
  });

  it('drops the key for page 1', () => {
    route.query = { page: '4', x: 'y' };
    const { page, stop } = setup();
    page.value = 1;
    expect(replace).toHaveBeenLastCalledWith({ path: '/tickets', query: { x: 'y' } });
    stop();
  });

  it('returns to page 1 when a ref in resetOn changes', async () => {
    route.query = { page: '3' };
    const text = ref('');
    const { page, stop } = setup([text]);
    text.value = 'a';
    await nextTick();
    expect(replace).toHaveBeenLastCalledWith({ path: '/tickets', query: {} });
    expect(page.value).toBe(1);
    stop();
  });

  it('returns to page 1 when a reactive object in resetOn changes deep', async () => {
    route.query = { page: '3' };
    const filters = reactive({ type: [] });
    const { page, stop } = setup([filters]);
    filters.type.push('bug');
    await nextTick();
    expect(replace).toHaveBeenLastCalledWith({ path: '/tickets', query: {} });
    expect(page.value).toBe(1);
    stop();
  });

  it('replaces nothing on a reset already on page 1', async () => {
    const text = ref('');
    const { stop } = setup([text]);
    text.value = 'a';
    await nextTick();
    text.value = 'ab';
    await nextTick();
    expect(replace).not.toHaveBeenCalled();
    stop();
  });
});
