import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useAddLink } from '@/composables/useAddLink.js';

vi.mock('@/composables/useTicketSearch.js', () => ({ useTicketSearch: () => ({ items: ref([]) }) }));
vi.stubGlobal('document', { getElementById: () => null });

describe('useAddLink', () => {
  it('toggle opens a fresh form, and closes an open one without starting it over', () => {
    const { isOpen, term, toggle } = useAddLink('ABC-0001', null, () => []);
    toggle();
    expect(isOpen.value).toBe(true);
    term.value = 'parser';
    toggle();
    expect(isOpen.value).toBe(false);
    toggle();
    expect(isOpen.value).toBe(true);
    expect(term.value).toBe('');
  });
});
