// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SlideYReverseTransition from '@/components/animations/SlideYReverseTransition.vue';

let app;
const root = document.body.appendChild(document.createElement('div'));

afterEach(() => app?.unmount());

describe('SlideYReverseTransition', () => {
  it('adds the entering class when its child appears and the leaving class when it goes', async () => {
    const shown = ref(false);
    app = createApp({
      render: () => h(SlideYReverseTransition, null, { default: () => (shown.value ? h('div', { id: 'bar' }) : null) }),
    });
    app.mount(root);

    shown.value = true;
    await nextTick();
    expect(root.querySelector('#bar').classList.contains('slide-y-reverse-transition-entering')).toBe(true);

    shown.value = false;
    await nextTick();
    expect(root.querySelector('#bar').classList.contains('slide-y-reverse-transition-leaving')).toBe(true);
  });
});
