// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketMeta from '@/components/ticket/TicketMeta.vue';
import { useMeta } from '@/composables/useMeta.js';

let app;
const host = document.createElement('div');
const initialMeta = useMeta().meta.value;

// Renders the drawer's fields card for the ticket into the host.
function mount(fields, columns, variant, ref) {
  const ticket = { code: 'DEV-0010', column: 'done', type: 'feature', labels: [], ...fields };
  app = createApp({ render: () => h(TicketMeta, { ticket, columns, variant, ref }) });
  app.mount(host);
  return host;
}

afterEach(() => {
  app?.unmount();
  useMeta().meta.value = initialMeta;
});

describe('TicketMeta priority chip', () => {
  it('has no prepend padding when the ticket has no priority', () => {
    const chip = mount({}).querySelector('[data-field="priority"]');
    expect(chip.classList.contains('field-chip-prepended')).toBe(false);
  });

  it('has prepend padding when the ticket has a priority', () => {
    const chip = mount({ priority: 'High' }).querySelector('[data-field="priority"]');
    expect(chip.classList.contains('field-chip-prepended')).toBe(true);
  });
});

describe('TicketMeta card', () => {
  const ticket = { created: '2026-01-01T00:00:00Z', updated: '2026-01-02T00:00:00Z', reporter: 'ada' };

  it('reads the terms in order, the fields then the dates', () => {
    const terms = [...mount(ticket).querySelectorAll('dt')].map((dt) => dt.textContent);
    expect(terms).toEqual(['Status', 'Priority', 'Assignee', 'Points', 'Due date', 'Labels', 'Opened', 'Updated']);
  });

  it('shows the status as a menu button with write access', () => {
    useMeta().meta.value = { can_write: true, columns: [{ name: 'done' }], team: [] };
    const chip = mount(ticket).querySelector('[data-field="column"]');
    expect(chip.tagName).toBe('BUTTON');
  });

  it('shows the status as plain text without write access', () => {
    useMeta().meta.value = { can_write: false, columns: [{ name: 'done' }], team: [] };
    const root = mount(ticket);
    const chip = root.querySelector('[data-field="column"]');
    expect(chip.tagName).not.toBe('BUTTON');
    expect(chip.textContent).toContain('Done');
  });

  it('opens the status menu from openField', async () => {
    useMeta().meta.value = { can_write: true, columns: [{ name: 'todo' }, { name: 'done' }], team: [] };
    const original = Element.prototype.scrollIntoView;
    if (!original) Element.prototype.scrollIntoView = () => {};
    let fields;
    mount({}, undefined, undefined, (r) => (fields = r));
    try {
      fields.openField('column');
      await new Promise((r) => requestAnimationFrame(r));
      await nextTick();
      expect(host.querySelector('[data-field="column"]').getAttribute('aria-expanded')).toBe('true');
    } finally {
      if (!original) delete Element.prototype.scrollIntoView;
    }
  });

  it('sets two pairs per row by default', () => {
    const list = mount(ticket).querySelector('dl');
    expect(list.style.getPropertyValue('--description-list-columns')).toBe('64px minmax(0, 1fr) 64px minmax(0, 1fr)');
  });

  it('sets one pair per row when asked', () => {
    const list = mount({}, 1).querySelector('dl');
    expect(list.style.getPropertyValue('--description-list-columns')).toBe('76px minmax(0, 1fr)');
  });

  it('passes its columns to the date rows too', () => {
    const lists = mount(ticket, 1).querySelectorAll('dl');
    expect(lists).toHaveLength(2);
    for (const list of lists) {
      expect(list.style.getPropertyValue('--description-list-columns')).toBe('76px minmax(0, 1fr)');
    }
  });

  it('shows no divider or date rows when the ticket has no dates', () => {
    const root = mount({});
    expect(root.querySelectorAll('dl')).toHaveLength(1);
    expect(root.querySelector('hr, [role="separator"]')).toBeNull();
  });

  it('shows the divider above the date rows when the ticket has dates', () => {
    const root = mount(ticket);
    expect(root.querySelector('hr, [role="separator"]')).not.toBeNull();
  });
});

describe('TicketMeta variant', () => {
  it('draws a bordered card by default', () => {
    const card = mount({}).querySelector('.ticket-meta');
    expect(card.classList).toContain('sheet-border');
    expect(card.classList).not.toContain('ticket-meta-plain');
  });

  it('draws no border with plain', () => {
    const card = mount({}, 2, 'plain').querySelector('.ticket-meta');
    expect(card.classList).not.toContain('sheet-border');
    expect(card.classList).toContain('ticket-meta-plain');
    expect(card.classList).toContain('sheet-variant-plain');
  });
});

describe('TicketMeta search fields', () => {
  // Opens the menu of the chip for the field and waits for the teleported panel.
  async function openChip(field, ticket = {}) {
    useMeta().meta.value = { can_write: true, columns: [], team: [{ username: 'ada', name: 'Ada' }] };
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    mount(ticket).querySelector(`[data-field="${field}"]`).click();
    await nextTick();
    await nextTick();
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('opens the assignee menu with a field named Search assignees', async () => {
    await openChip('assignee');
    expect(document.body.querySelector('input[aria-label="Search assignees"]')).not.toBeNull();
  });

  it('opens the Priority menu with no field', async () => {
    await openChip('priority');
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
    expect(document.body.querySelector('input[aria-label^="Search"]')).toBeNull();
  });

  it('draws the chips of a viewer as plain text', async () => {
    useMeta().meta.value = { can_write: false, columns: [], team: [] };
    const chip = mount({}).querySelector('[data-field="assignee"]');
    expect(chip.tagName).not.toBe('BUTTON');
    expect(document.body.querySelector('input[aria-label^="Search"]')).toBeNull();
  });
});
