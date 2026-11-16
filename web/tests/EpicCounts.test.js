// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import EpicCounts from '@/components/ticket/EpicCounts.vue';

let app;
let root;

async function mount(progress) {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(EpicCounts, { progress }) });
  app.mount(root);
  await nextTick();
}

const squash = () => root.textContent.replace(/\s+/g, ' ').trim();
const bold = () => [...root.querySelectorAll('.epic-counts-number')].map((el) => el.textContent.trim());

describe('EpicCounts', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('words the tickets and points done and bolds the two done figures', async () => {
    await mount({ done: 2, total: 5, donePoints: 8, totalPoints: 17 });
    expect(squash()).toBe('2 of 5 tickets done, 8 of 17 points');
    expect(bold()).toEqual(['2', '8']);
  });

  it('bolds the done figures when the totals share their digits', async () => {
    await mount({ done: 12, total: 12, donePoints: 1, totalPoints: 112 });
    expect(bold()).toEqual(['12', '1']);
  });

  it('uses the singular for 1 and the plural for 0', async () => {
    await mount({ done: 1, total: 1, donePoints: 1, totalPoints: 1 });
    expect(squash()).toBe('1 of 1 ticket done, 1 of 1 point');
    app.unmount();
    root.remove();
    await mount({ done: 0, total: 0, donePoints: 0, totalPoints: 0 });
    expect(squash()).toBe('0 of 0 tickets done, 0 of 0 points');
  });
});
