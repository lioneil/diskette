// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { useTitleEdit } from '@/composables/useTitleEdit.js';

vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: ref(true) }) }));

const ticket = ref({ code: 'ABC-0001', hash: 'h1', title: 'Cache the config' });

function store() {
  return { saveEdit: vi.fn(async () => ({ conflict: { hash: 'h2' } })), isOwn: async () => false };
}

// Opens a title edit with a changed draft, presses Reload, and blurs the input as focus moves into the confirm dialog.
async function reloadWithBlur(writes) {
  const edit = useTitleEdit(() => ticket.value, writes);
  edit.begin();
  edit.draft.value = 'Cache it once';
  const reloading = edit.reload();
  await nextTick();
  edit.leave({ relatedTarget: null });
  return { edit, reloading };
}

describe('useTitleEdit', () => {
  it('saves nothing when the reload confirm takes focus, and keeps the draft when it is cancelled', async () => {
    const writes = store();
    const { edit, reloading } = await reloadWithBlur(writes);
    useConfirmDialog().cancel();
    await reloading;

    expect(writes.saveEdit).not.toHaveBeenCalled();
    expect(edit.session.state.value).toBe('editing');
    expect(edit.draft.value).toBe('Cache it once');
  });

  it('takes the disk title into the edit when the reload confirm is accepted', async () => {
    const writes = store();
    const { edit, reloading } = await reloadWithBlur(writes);
    useConfirmDialog().confirm();
    await reloading;

    expect(writes.saveEdit).not.toHaveBeenCalled();
    expect(edit.draft.value).toBe('Cache the config');
    expect(edit.isEditing.value).toBe(true);
  });
});
