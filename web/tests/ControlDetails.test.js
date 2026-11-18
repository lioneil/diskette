// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import ControlDetails from '@/components/controls/ControlDetails.vue';

let app;
const host = document.createElement('div');

const mount = (props) => {
  app = createApp({ render: () => h(ControlDetails, props) });
  app.mount(host);
  return host.firstElementChild;
};

afterEach(() => app?.unmount());

describe('ControlDetails', () => {
  it('keeps its height while empty when reserved', () => {
    const el = mount({ reserved: true });
    expect(el.classList.contains('control-details-reserved')).toBe(true);
    expect(el.textContent).toBe('');
  });

  it('is not reserved by default', () => {
    expect(mount({}).classList.contains('control-details-reserved')).toBe(false);
  });

  it('lists the error messages in place of the hint while invalid', () => {
    const el = mount({
      invalid: true,
      messages: ['Required', 'Too long'],
      errorId: 'e1',
      hint: 'Help',
      hintId: 'h1',
      showsHint: true,
    });
    const list = el.querySelector('ul.control-error-messages');
    expect(list.id).toBe('e1');
    expect(list.querySelectorAll('li')).toHaveLength(2);
    expect(el.querySelector('.control-hint')).toBeNull();
  });

  it('shows the hint when it shows', () => {
    const el = mount({ hint: 'Help', hintId: 'h1', showsHint: true });
    const hint = el.querySelector('p.control-hint');
    expect(hint.id).toBe('h1');
    expect(hint.textContent).toBe('Help');
  });
});
