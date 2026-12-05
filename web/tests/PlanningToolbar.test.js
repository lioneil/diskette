// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PlanningToolbar from '@/components/planning/PlanningToolbar.vue';

// Draws what a filter menu is given as data attributes, so the toolbar's bindings can be read.
vi.mock('@/components/board/FilterPopover.vue', () => {
  const FilterPopover = (props) =>
    h('span', {
      class: 'menu',
      'data-text': props.text,
      'data-searchable': String(!!props.searchable),
      'data-search-label': props.searchAriaLabel ?? '',
    });
  FilterPopover.props = { text: String, searchable: Boolean, searchAriaLabel: String };
  return { default: FilterPopover };
});

let app;
const host = document.createElement('div');

afterEach(() => app?.unmount());

describe('PlanningToolbar', () => {
  it('gives the Assignee and Label menus a named search field and the Type menu none', () => {
    app = createApp({ render: () => h(PlanningToolbar) });
    app.mount(host);
    const menus = Object.fromEntries(
      [...host.querySelectorAll('.menu')].map((el) => [
        el.getAttribute('data-text'),
        { searchable: el.getAttribute('data-searchable'), searchLabel: el.getAttribute('data-search-label') },
      ]),
    );
    expect(menus.Assignee.searchable).toBe('true');
    expect(menus.Assignee.searchLabel).toBe('Search assignees');
    expect(menus.Label.searchable).toBe('true');
    expect(menus.Label.searchLabel).toBe('Search labels');
    expect(menus.Type.searchable).toBe('false');
    expect(menus.Type.searchLabel).toBe('');
  });
});
