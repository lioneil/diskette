import { computed } from 'vue';
import { useRouter } from 'vue-router';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFieldSave } from '@/composables/useFieldSave.js';
import { useSprints } from '@/composables/useSprints.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// The keys of the first row of the epic and sprint menus, which go to the epic or the board instead of choosing it.
const OPEN = '#open';
const BOARD = '#board';

/**
 * Provides the ticket's epic and sprint as the breadcrumbs in the drawer header: what each crumb shows and links to,
 * the menus that move the ticket to another epic or sprint, and what a menu choice does. An epic heads the tree, so it
 * has no epic menu and no sprint menu.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the open ticket.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The store bound to
 *   the open ticket.
 * @param {{ epic?: import('vue').Ref<{ open: () => void, element?: HTMLElement } | null>, sprint?: import('vue').Ref<{ open: () => void, element?: HTMLElement } | null> }} [chips] - The
 *   template refs of the epic and sprint chips.
 * @returns {{
 *   isEpic: import('vue').ComputedRef<boolean>,
 *   epic: import('vue').ComputedRef<{ code: string, label: string, link: string | null }>,
 *   sprint: import('vue').ComputedRef<{ code: string, label: string, link: string | null }>,
 *   menus: import('vue').ComputedRef<{ epic: import('@/composables/useDropMenu.js').MenuItem[] | null, sprint: import('@/composables/useDropMenu.js').MenuItem[] | null }>,
 *   pick: (crumb: 'epic' | 'sprint', key: string) => void,
 *   open: (crumb: 'epic' | 'sprint') => void,
 * }} Whether the ticket is an epic, the code, accessible name and link of the epic and of the sprint (the code is
 *   empty and the link null while unset), the items of the epic menu and of the sprint menu (each null for an epic), and the
 *   function that applies a menu choice (pick(crumb, key)): Open goes to the epic, Show goes to the board filtered by
 *   the sprint, and any other key is saved as the parent or the sprint, and the function that opens a crumb's menu, which
 *   does nothing until its chip mounts, after scrolling the chip into view.
 */
export const useTicketBreadcrumbs = (ticket, writes, chips = {}) => {
  const { tickets } = useBoard();
  const { sprints, loadSprints } = useSprints();
  const { open: openTicket } = useTicketRoute();
  const { mark, sprintItems } = useFieldMenus();
  const router = useRouter();
  const save = useFieldSave(ticket, writes);

  loadSprints();

  const isEpic = computed(() => ticket().type === 'epic');
  const boardLink = (code) => `/board?sprint[0]=${code}`;

  const epic = computed(() => {
    const code = ticket().parent || '';
    if (!code) return { code, label: 'Epic: none', link: null };
    const title = tickets.value.find((x) => x.code === code)?.title;
    return { code, label: `Epic: ${title ? `${code}, ${title}` : code}`, link: `/board/${code}` };
  });

  const sprint = computed(() => {
    const code = ticket().sprint || '';
    if (!code) return { code, label: 'Sprint: none', link: null };
    const name = sprints.value.find((s) => s.code === code)?.name;
    return { code, label: `Sprint: ${name ? `${code}, ${name}` : code}`, link: boardLink(code) };
  });

  const menus = computed(() => {
    const t = ticket();
    const openEpic = t.parent
      ? [{ key: OPEN, label: `Open ${t.parent}`, icon: IconExternalLink, role: 'menuitem' }]
      : [];
    const showSprint = t.sprint
      ? [{ key: BOARD, label: `Show ${t.sprint} on the board`, icon: IconColumns3, role: 'menuitem' }]
      : [];
    return {
      epic: isEpic.value
        ? null
        : [
            ...openEpic,
            ...mark(
              [
                ...tickets.value
                  .filter((x) => x.type === 'epic' && x.code !== t.code)
                  .map((x) => ({ key: x.code, label: `${x.code} ${x.title}` })),
                { key: '', label: 'No epic' },
              ],
              t.parent || '',
            ),
          ],
      sprint: isEpic.value ? null : [...showSprint, ...sprintItems(sprints.value, t.sprint || '')],
    };
  });

  const pick = (crumb, key) => {
    if (key === OPEN) openTicket(ticket().parent);
    else if (key === BOARD) router.push(boardLink(ticket().sprint));
    else save.pick(crumb === 'epic' ? 'parent' : 'sprint', key);
  };

  const open = (crumb) => {
    const chip = chips[crumb]?.value;
    chip?.element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    chip?.open();
  };

  return { isEpic, epic, sprint, menus, pick, open };
};
