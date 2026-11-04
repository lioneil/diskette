import { completeSprint, createSprint, editSprint, startSprint } from '@/api/sprints.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useSprints } from '@/composables/useSprints.js';
import { useToast } from '@/composables/useToast.js';

/**
 * The four changes the Planning page makes to a sprint. A change that works loads the sprints and the tickets again
 * (completing a sprint moves tickets), toasts, and has a screen reader say so, with the CLI's wording. One the server
 * refuses toasts the server's message and resolves to null.
 *
 * @returns {{
 *   plan: (fields: object) => Promise<object | null>,
 *   edit: (code: string, fields: object, hash: string) => Promise<object | null>,
 *   start: (code: string) => Promise<object | null>,
 *   complete: (code: string) => Promise<object | null>,
 * }} Each change, resolving to the sprint the server answered, or null when it was refused. `edit` throws instead when
 *   the sprint changed since `hash` (status 409), for the dialog's conflict notice.
 */
export const useSprintWrites = () => {
  const { reloadSprints } = useSprints();
  const { load } = useBoard();
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  const refresh = () => Promise.all([reloadSprints(), load()]);
  const said = (text, heard = text) => {
    toast(text);
    announce(heard);
  };
  const refused = (e) => {
    toast(e.message, 'warning');
    return null;
  };

  const plan = async (fields) => {
    try {
      const saved = await createSprint(fields);
      await refresh();
      said(`Planned ${saved.code}`);
      return saved;
    } catch (e) {
      return refused(e);
    }
  };

  const edit = async (code, fields, hash) => {
    try {
      const saved = await editSprint(code, fields, hash);
      await refresh();
      said(`Saved ${code}`);
      return saved;
    } catch (e) {
      if (e.status === 409) throw e;
      return refused(e);
    }
  };

  const start = async (code) => {
    try {
      const saved = await startSprint(code);
      await refresh();
      said(`Started ${code}, ${count(saved.scope_points, 'point')} committed`);
      return saved;
    } catch (e) {
      return refused(e);
    }
  };

  const complete = async (code) => {
    try {
      const saved = await completeSprint(code);
      await refresh();
      const moved = saved.moved ?? [];
      const tail = moved.length
        ? `${count(moved.length, 'ticket')} moved to ${moved[0].to || 'the backlog'}`
        : 'no tickets moved';
      said(`Completed ${code}: ${count(saved.done_points, 'point')} done, ${tail}`, `Completed ${code}, ${tail}`);
      return saved;
    } catch (e) {
      return refused(e);
    }
  };

  return { plan, edit, start, complete };
};
