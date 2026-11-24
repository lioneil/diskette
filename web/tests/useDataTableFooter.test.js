// @vitest-environment happy-dom
import { createApp, nextTick, reactive } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const apps = [];

// Runs the composable inside a mounted app over props the test changes, and returns what it gives back.
async function load(initial = {}) {
  vi.resetModules();
  const { useDataTableFooter } = await import('@/composables/useDataTableFooter.js');
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  const props = reactive({
    page: 1,
    itemsPerPage: 50,
    itemsPerPageOptions: [25, 50, 100],
    itemsLength: 183,
    ...initial,
  });
  const onPage = vi.fn();
  const onItemsPerPage = vi.fn();
  let footer;
  const app = createApp({
    setup: () => {
      footer = useDataTableFooter(props, onPage, onItemsPerPage);
      return () => null;
    },
  });
  app.mount(document.createElement('div'));
  apps.push(app);
  const said = [];
  const { watch } = await import('vue');
  watch(useAnnounce().message, (m) => m && said.push(m), { flush: 'sync' });
  return { props, onPage, onItemsPerPage, footer, said };
}

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
});

describe('the table footer', () => {
  it('reads the range of the first, a middle and the last page', async () => {
    const { props, footer } = await load();
    expect(footer.range.value).toBe('1 to 50 of 183');
    props.page = 2;
    expect(footer.range.value).toBe('51 to 100 of 183');
    props.page = 4;
    expect(footer.range.value).toBe('151 to 183 of 183');
    expect(footer.length.value).toBe(4);
  });

  it('counts at least one page', async () => {
    const { footer } = await load({ itemsLength: 0 });
    expect(footer.length.value).toBe(1);
  });

  it('checks the current size', async () => {
    const { footer } = await load();
    expect(footer.sizeItems.value).toEqual([
      { key: '25', label: '25', checked: false },
      { key: '50', label: '50', checked: true },
      { key: '100', label: '100', checked: false },
    ]);
  });

  it('announces the range after a page change from the footer', async () => {
    const { props, onPage, footer, said } = await load();
    footer.setPage(2);
    expect(onPage).toHaveBeenCalledWith(2);
    await nextTick();
    expect(said).toEqual([]);
    props.page = 2;
    await nextTick();
    await nextTick();
    expect(said).toEqual(['Showing 51 to 100 of 183']);
  });

  it('announces the first page at the new size after a size change from the footer', async () => {
    const { props, onItemsPerPage, footer, said } = await load({ page: 3 });
    footer.setItemsPerPage('25');
    expect(onItemsPerPage).toHaveBeenCalledWith(25);
    await nextTick();
    expect(said).toEqual([]);
    props.itemsPerPage = 25;
    await nextTick();
    await nextTick();
    expect(said).toEqual([]);
    props.page = 1;
    await nextTick();
    await nextTick();
    expect(said).toEqual(['Showing 1 to 25 of 183']);
  });

  it('announces a size change from page 1 once the size arrives', async () => {
    const { props, footer, said } = await load({ page: 1 });
    footer.setItemsPerPage('25');
    props.itemsPerPage = 25;
    await nextTick();
    await nextTick();
    expect(said).toEqual(['Showing 1 to 25 of 183']);
  });

  it('sends nothing and announces nothing for the page already shown', async () => {
    const { props, onPage, footer, said } = await load({ page: 2 });
    footer.setPage(2);
    expect(onPage).not.toHaveBeenCalled();
    props.page = 3;
    await nextTick();
    await nextTick();
    expect(said).toEqual([]);
  });

  it('sends nothing and announces nothing for the size already checked', async () => {
    const { props, onItemsPerPage, footer, said } = await load({ page: 2 });
    footer.setItemsPerPage('50');
    expect(onItemsPerPage).not.toHaveBeenCalled();
    props.page = 1;
    await nextTick();
    await nextTick();
    expect(said).toEqual([]);
  });

  it('announces nothing for a page change from outside', async () => {
    const { props, said } = await load();
    props.page = 3;
    await nextTick();
    await nextTick();
    expect(said).toEqual([]);
  });
});
