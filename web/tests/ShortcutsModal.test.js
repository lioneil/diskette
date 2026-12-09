// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import ShortcutsModal from '@/components/shortcuts/ShortcutsModal.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

let app;
let root;

async function open(sprints) {
  useMeta().meta.value = { sprints, can_write: true };
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(ShortcutsModal) });
  app.mount(root);
  useShortcutsModal().open();
  await nextTick();
  return document.body.textContent;
}

afterEach(() => {
  useShortcutsModal().close();
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
  useMeta().meta.value = null;
});

describe('ShortcutsModal', () => {
  it('lists the Planning rows while sprints are on', async () => {
    const text = await open(true);
    expect(text).toContain('Open Planning');
    expect(text).toContain('On the Planning page');
    expect(text).toContain('Change the sprint');
    expect(text).toContain('Filter the board, the Planning page or the Tickets page');
  });

  it('lists the Selection group for a writer while sprints are on and not while they are off', async () => {
    const text = await open(true);
    expect(text).toContain('Selection');
    expect(text).toContain('Toggle the focused ticket');
    expect(text).toContain('Clear the selection');
    app.unmount();
    root.remove();
    expect(await open(false)).not.toContain('Toggle the focused ticket');
  });

  it('lists no Planning row while sprints are off', async () => {
    const text = await open(false);
    expect(text).toContain('Open Tickets');
    expect(text).not.toContain('Open Planning');
    expect(text).not.toContain('On the Planning page');
    expect(text).not.toContain('Change the sprint');
    expect(text).toContain('Filter the board or the Tickets page');
    expect(text).toContain('Clear the filter on the board or the Tickets page');
  });
});
