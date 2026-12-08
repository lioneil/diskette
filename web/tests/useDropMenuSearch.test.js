// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, createApp, h, nextTick, reactive, ref } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useDropMenuSearch } from '@/composables/useDropMenuSearch.js';

const alice = { key: 'alice', label: 'Alice', checked: false };
const bob = { key: 'bob', label: 'Bob', checked: false };
const carol = { key: 'carol', label: 'Carol', checked: false };
const nobody = { key: '', label: 'Unassigned', pinned: true, checked: false };

// Runs useDropMenuSearch inside a mounted component, so its cleanup runs when the app unmounts.
function setup(items, { role = 'menuitemcheckbox', searchable = true, open = true, onPickAll = () => {} } = {}) {
  const props = reactive({ items, itemTitle: 'label', itemValue: 'key', role, searchable });
  const sub = ref(-1);
  const isOpen = ref(open);
  let result;
  const app = createApp({
    setup() {
      result = useDropMenuSearch(
        props,
        computed(() => props.items),
        sub,
        isOpen,
        onPickAll,
      );
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return { props, sub, isOpen, app, search: result };
}

const labels = (search) => search.view.value.map((it) => (it.separator ? '---' : it.label));

afterEach(() => vi.useRealTimers());

describe('useDropMenuSearch', () => {
  it('lists the items as they are while the query is empty', () => {
    const { search } = setup([alice, bob], { role: 'menuitemradio' });
    expect(labels(search)).toEqual(['Alice', 'Bob']);
    expect(search.hasQuery.value).toBe(false);
  });

  it('narrows by the trimmed query and reports a query of spaces as none', () => {
    const { search } = setup([alice, bob, carol], { role: 'menuitemradio' });
    search.query.value = '  ';
    expect(search.hasQuery.value).toBe(false);
    search.query.value = ' AL ';
    expect(labels(search)).toEqual(['Alice']);
    expect(search.hasQuery.value).toBe(true);
  });

  it('lists no Select all while a submenu is open', () => {
    const { search, sub } = setup([alice, bob, { key: 's', label: 'S', submenu: [carol] }]);
    expect(search.view.value[0].bulk).toBe(true);
    sub.value = 2;
    expect(search.view.value.some((it) => it.bulk)).toBe(false);
  });

  it('calls onPickAll with the target keys and the state to set', () => {
    const onPickAll = vi.fn();
    const { search } = setup([alice, bob, nobody], { onPickAll });
    search.pickAll();
    expect(onPickAll).toHaveBeenCalledWith(['alice', 'bob'], true);
  });

  it('says No matches only when nothing is left but pinned rows kept for being pinned', () => {
    const { search } = setup([alice, nobody]);
    search.query.value = 'zzz';
    expect(search.hasNoMatches.value).toBe(true);
    search.query.value = 'ali';
    expect(search.hasNoMatches.value).toBe(false);
  });

  it('counts a pinned row whose label holds the query as a match', () => {
    const { search } = setup([alice, nobody], { role: 'menuitemradio' });
    search.query.value = 'una';
    expect(search.hasNoMatches.value).toBe(false);
  });

  it('never counts a heading as a match, even when its label holds the query', () => {
    const { search } = setup([{ heading: true, label: 'Alpha team' }, alice, bob]);
    search.query.value = 'al';
    expect(search.view.value[0].note).toBe('1 match');
  });

  it('never counts a back row as a match, even when its label holds the query', () => {
    const back = { key: 'back', label: 'Move to', back: true };
    const { search } = setup([back, alice, bob], { role: 'menuitemradio' });
    search.query.value = 'mov';
    expect(search.hasNoMatches.value).toBe(true);
  });

  describe('announcement', () => {
    const { message } = useAnnounce();

    it('waits for the menu to be open', async () => {
      vi.useFakeTimers();
      message.value = '';
      const { search, isOpen } = setup([alice, bob], { open: false });
      search.query.value = 'a';
      await vi.advanceTimersByTimeAsync(1000);
      expect(message.value).toBe('');
      isOpen.value = true;
      search.query.value = 'al';
      await vi.advanceTimersByTimeAsync(500);
      expect(message.value).toBe('1 match');
    });

    it('cancels a pending announcement', async () => {
      vi.useFakeTimers();
      message.value = '';
      const { search } = setup([alice, bob]);
      search.query.value = 'a';
      await nextTick();
      search.cancelAnnounce();
      await vi.advanceTimersByTimeAsync(1000);
      expect(message.value).toBe('');
    });

    it('cancels a pending announcement when its scope ends', async () => {
      vi.useFakeTimers();
      message.value = '';
      const { search, app } = setup([alice, bob]);
      search.query.value = 'a';
      await nextTick();
      app.unmount();
      await vi.advanceTimersByTimeAsync(1000);
      expect(message.value).toBe('');
    });
  });
});
