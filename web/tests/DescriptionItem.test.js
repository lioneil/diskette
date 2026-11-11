// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import DescriptionItem from '@/components/containers/DescriptionItem.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';

let app;
const host = document.createElement('div');

// Renders one item inside a list into the host, and returns the list element.
function mount(props) {
  app = createApp({
    render: () => h(DescriptionList, null, () => h(DescriptionItem, props, () => h('span', { id: 'value' }, 'Ada'))),
  });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('DescriptionItem', () => {
  it('renders the term in a dt and the slot in a dd', () => {
    const list = mount({ term: 'Assignee' });
    expect(list.querySelector('dt').textContent).toBe('Assignee');
    expect(list.querySelector('dd #value').textContent).toBe('Ada');
  });

  it('draws the term dim when muted', () => {
    expect(mount({ term: 'Assignee', muted: true }).querySelector('dt').classList).toContain('description-term-muted');
  });

  it('draws the term plain by default', () => {
    expect(mount({ term: 'Assignee' }).querySelector('dt').classList).not.toContain('description-term-muted');
  });
});
