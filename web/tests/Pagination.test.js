// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Pagination from '@/components/controls/Pagination.vue';

let app;
const host = document.createElement('div');
document.body.append(host);

// Stubs window.matchMedia so the phone query matches or not.
function stubMedia(matches) {
  window.matchMedia = () => ({ matches, addEventListener() {}, removeEventListener() {} });
}

// Mounts the control with the props and listeners into the host.
function mount(props, listeners = {}) {
  app = createApp({ render: () => h(Pagination, { ...props, ...listeners }) });
  app.mount(host);
  return host.querySelector('nav');
}

const button = (name) => host.querySelector(`button[aria-label="${name}"]`);

afterEach(() => {
  app?.unmount();
  app = undefined;
  host.innerHTML = '';
});

describe('Pagination', () => {
  it('is a nav named Pagination', () => {
    stubMedia(false);
    mount({ modelValue: 1, length: 4 });
    expect(host.querySelector('nav[aria-label="Pagination"]')).not.toBeNull();
  });

  it('marks the current page', () => {
    stubMedia(false);
    mount({ modelValue: 2, length: 4 });
    const current = [...host.querySelectorAll('[aria-current="page"]')];
    expect(current).toHaveLength(1);
    expect(current[0]).toBe(button('Page 2'));
  });

  it('names its buttons', () => {
    stubMedia(false);
    mount({ modelValue: 2, length: 4 });
    expect(button('Previous page')).not.toBeNull();
    expect(button('Next page')).not.toBeNull();
    expect(button('Page 3')).not.toBeNull();
  });

  it('disables Previous on the first page and Next on the last', () => {
    stubMedia(false);
    mount({ modelValue: 1, length: 4 });
    expect(button('Previous page').disabled).toBe(true);
    expect(button('Next page').disabled).toBe(false);
    app.unmount();
    mount({ modelValue: 4, length: 4 });
    expect(button('Previous page').disabled).toBe(false);
    expect(button('Next page').disabled).toBe(true);
  });

  it('emits the page pressed', () => {
    stubMedia(false);
    const onUpdate = vi.fn();
    mount({ modelValue: 1, length: 4 }, { 'onUpdate:modelValue': onUpdate });
    button('Page 3').click();
    button('Next page').click();
    expect(onUpdate.mock.calls).toEqual([[3], [2]]);
  });

  it('emits nothing for a press on the current page', () => {
    stubMedia(false);
    const onUpdate = vi.fn();
    mount({ modelValue: 2, length: 4 }, { 'onUpdate:modelValue': onUpdate });
    button('Page 2').click();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('hides each ellipsis from assistive technology', () => {
    stubMedia(false);
    mount({ modelValue: 5, length: 10 });
    const gaps = [...host.querySelectorAll('.pagination-gap')];
    expect(gaps).toHaveLength(2);
    for (const gap of gaps) {
      expect(gap.getAttribute('aria-hidden')).toBe('true');
      expect(gap.textContent).toBe('…');
    }
  });

  it('draws Page N of M on a phone', async () => {
    stubMedia(true);
    mount({ modelValue: 2, length: 4 });
    await nextTick();
    expect(host.querySelector('nav').textContent).toContain('Page 2 of 4');
    expect(button('Page 3')).toBeNull();
    expect(button('Previous page')).not.toBeNull();
    expect(button('Next page')).not.toBeNull();
  });
});
