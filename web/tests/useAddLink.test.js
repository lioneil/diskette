import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useAddLink } from '@/composables/useAddLink.js';

vi.mock('@/composables/useTicketSearch.js', () => ({ useTicketSearch: () => ({ items: ref([]) }) }));
vi.stubGlobal('document', { getElementById: () => null });

describe('useAddLink', () => {
  it('toggle opens a fresh form, and closes an open one without starting it over', () => {
    const { open, term, toggle } = useAddLink('ABC-0001', null, () => []);
    toggle();
    expect(open.value).toBe(true);
    term.value = 'parser';
    toggle();
    expect(open.value).toBe(false);
    toggle();
    expect(open.value).toBe(true);
    expect(term.value).toBe('');
  });
});
