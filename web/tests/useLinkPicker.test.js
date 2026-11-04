import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useLinkPicker } from '@/composables/useLinkPicker.js';

vi.mock('@/composables/useTicketSearch.js', () => ({ useTicketSearch: () => ({ ticketItems: ref([]) }) }));
vi.stubGlobal('document', { getElementById: () => null });

describe('useLinkPicker', () => {
  it('toggle opens a fresh form, and closes an open one without starting it over', () => {
    const { isOpen, term, toggle } = useLinkPicker('ABC-0001', null, () => []);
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
