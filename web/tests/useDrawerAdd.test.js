import { beforeEach, describe, expect, it, vi } from 'vitest';

const collapse = vi.hoisted(() => ({ isCollapsed: vi.fn(), expand: vi.fn() }));
vi.mock('@/composables/useDrawerCollapse.js', () => ({ useDrawerCollapse: () => collapse }));
vi.mock('@/composables/useAddDocumentModal.js', () => ({ useAddDocumentModal: () => ({ open: vi.fn() }) }));
vi.mock('@/composables/useNewTicketModal.js', () => ({ useNewTicketModal: () => ({ open: vi.fn() }) }));

import { useDrawerAdd } from '@/composables/useDrawerAdd.js';

describe('useDrawerAdd addLink', () => {
  let begin;
  let toggle;

  beforeEach(() => {
    collapse.isCollapsed.mockReset();
    collapse.expand.mockReset();
    begin = vi.fn();
    toggle = vi.fn();
  });

  it('expands a collapsed Links section and begins the form when the form is closed', () => {
    collapse.isCollapsed.mockReturnValue(true);
    useDrawerAdd().addLink(false, begin, toggle);
    expect(collapse.isCollapsed).toHaveBeenCalledWith('links');
    expect(collapse.expand).toHaveBeenCalledWith('links');
    expect(begin).toHaveBeenCalledTimes(1);
    expect(toggle).not.toHaveBeenCalled();
  });

  it('expands a collapsed Links section and leaves an open form open', () => {
    collapse.isCollapsed.mockReturnValue(true);
    useDrawerAdd().addLink(true, begin, toggle);
    expect(collapse.expand).toHaveBeenCalledWith('links');
    expect(begin).not.toHaveBeenCalled();
    expect(toggle).not.toHaveBeenCalled();
  });

  it('toggles the form when the Links section is expanded', () => {
    collapse.isCollapsed.mockReturnValue(false);
    useDrawerAdd().addLink(false, begin, toggle);
    expect(collapse.expand).not.toHaveBeenCalled();
    expect(begin).not.toHaveBeenCalled();
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});
