import { computed } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

// The sprint that scopes the board follows the shared sprints and the sprints setting, so a sprint that starts or
// completes, or a switch of the setting, changes it with no state of its own here.
// Until the meta loads the sprints setting is unknown, so the board has no sprint scope and shows no banner.
const { active, isLoaded } = useSprints();
const { isUsingSprints } = useSprintsSetting();
const { meta } = useMeta();

const isKnown = computed(() => meta.value !== null);
const sprint = computed(() => (isKnown.value && isUsingSprints.value && active.value ? active.value : null));
const isMissing = computed(() => isKnown.value && isUsingSprints.value && isLoaded.value && !active.value);

/**
 * Whether a ticket belongs in the sprint that scopes the board.
 *
 * @param {{ sprint?: string }} ticket - The ticket to test.
 * @returns {boolean} True for every ticket while no sprint scopes the board, otherwise true for a ticket in the
 *   active sprint.
 */
const isInScope = (ticket) => !sprint.value || ticket.sprint === sprint.value.code;

/**
 * Tells which sprint scopes the board.
 *
 * @returns {{
 *   sprint: import('vue').ComputedRef<import('@/api/sprints.js').Sprint | null>,
 *   isInScope: (ticket: { sprint?: string }) => boolean,
 *   isMissing: import('vue').ComputedRef<boolean>,
 * }} The active sprint while sprints are on, and null while they are off or none is active; the call that tells
 *   whether a ticket is in scope; and whether sprints are on and loaded with none active.
 */
export const useBoardSprint = () => ({ sprint, isInScope, isMissing });
