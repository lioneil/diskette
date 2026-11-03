// @vitest-environment happy-dom
import { effectScope, nextTick, reactive, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({ route: null, router: null }));
const said = vi.hoisted(() => []);
vi.mock('vue-router', () => ({ useRoute: () => nav.route, useRouter: () => nav.router }));
vi.mock('@/composables/useAnnounce.js', () => ({ useAnnounce: () => ({ announce: (text) => said.push(text) }) }));

import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md' };
const PLAN = { kind: 'plan', path: 'docs/dev/done/DEV-0010/DEV-0010-plan-sprints.md' };

let scope;

// The ticket drawer's use of the composable: DEV-0010 on screen with its spec and plan, unless the test says otherwise.
function drawer({ ticket = ref({ code: 'DEV-0010' }), docs = ref([SPEC, PLAN]) } = {}) {
  return { ticket, docs, ...scope.run(() => useDocumentDrawer({ ticket, docs })) };
}

describe('the open document', () => {
  beforeEach(() => {
    nav.route = reactive({ path: '/board/DEV-0010', query: { sprint: 'SPRINT-0001' } });
    nav.router = {
      replace: vi.fn(async (to) => {
        nav.route.path = to.path;
        nav.route.query = to.query;
      }),
    };
    said.length = 0;
    document.body.innerHTML = '';
    scope = effectScope();
  });

  afterEach(() => scope.stop());

  it('opens a document by naming it in the address, keeping the board filters', async () => {
    const d = drawer();
    await d.open(SPEC.path);
    expect(nav.router.replace).toHaveBeenCalledWith({
      path: '/board/DEV-0010',
      query: { sprint: 'SPRINT-0001', doc: SPEC.path },
    });
    expect(d.doc.value).toEqual(SPEC);
    expect(d.isOpen(SPEC.path)).toBe(true);
  });

  it('closes it by taking doc out of the address', async () => {
    nav.route.query = { sprint: 'SPRINT-0001', doc: SPEC.path };
    const d = drawer();
    await d.close();
    expect(nav.route.query).toEqual({ sprint: 'SPRINT-0001' });
    expect(d.doc.value).toBeNull();
  });

  it('toggles the open document closed and another one open', async () => {
    const d = drawer();
    await d.toggle(SPEC.path);
    expect(d.isOpen(SPEC.path)).toBe(true);
    await d.toggle(PLAN.path);
    expect(d.isOpen(PLAN.path)).toBe(true);
    await d.toggle(PLAN.path);
    expect(d.path.value).toBe('');
  });

  it('shows nothing for an address that names no document of the ticket', () => {
    nav.route.query = { doc: 'docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md' };
    expect(drawer().doc.value).toBeNull();
  });

  it('puts focus back on the document row when asked', async () => {
    document.body.innerHTML = `<button data-doc-path="${PLAN.path}">Plan</button><button data-doc-path="${SPEC.path}">Spec</button>`;
    nav.route.query = { doc: SPEC.path };
    await drawer().close({ returnFocus: true });
    expect(document.activeElement.dataset.docPath).toBe(SPEC.path);
  });

  it('announces an open, a swap and a close made on the ticket on screen', async () => {
    const d = drawer();
    await d.open(SPEC.path);
    await nextTick();
    expect(d.isOpenedByReader.value).toBe(true);
    await d.open(PLAN.path);
    await nextTick();
    await d.close();
    await nextTick();
    expect(said).toEqual(['Reading the spec', 'Reading the plan', 'Closed the plan']);
  });

  it('opens quietly when the document arrives with its ticket', async () => {
    nav.route.query = { doc: SPEC.path };
    const ticket = ref(null);
    const docs = ref([]);
    const d = drawer({ ticket, docs });
    ticket.value = { code: 'DEV-0010' };
    docs.value = [SPEC, PLAN];
    await nextTick();
    expect(d.doc.value).toEqual(SPEC);
    expect(d.isOpenedByReader.value).toBe(false);
    expect(said).toEqual([]);
  });

  it('closes and says so when the open document is removed', async () => {
    nav.route.query = { doc: PLAN.path };
    const docs = ref([SPEC, PLAN]);
    drawer({ docs });
    docs.value = [SPEC];
    await nextTick();
    expect(said).toEqual(['Closed the plan: its file was removed']);
    expect(nav.route.query.doc).toBeUndefined();
  });

  it('offers open, close and toggle to a caller without the ticket', async () => {
    const d = scope.run(() => useDocumentDrawer());
    await d.open(SPEC.path);
    expect(d.isOpen(SPEC.path)).toBe(true);
    expect(d.doc.value).toBeNull();
  });
});
