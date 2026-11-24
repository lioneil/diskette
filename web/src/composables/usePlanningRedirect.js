import { watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

/**
 * Sends the Planning page to the board while the project uses no sprints, keeping the open ticket in the address. It
 * acts when the page loads and again when sprints are turned off while the page is open. Only the path is kept.
 */
export const usePlanningRedirect = () => {
  const route = useRoute();
  const router = useRouter();
  const { isUsingSprints } = useSprintsSetting();
  watch(
    isUsingSprints,
    (isOn) => {
      if (!isOn) router.replace(route.params.code ? `/board/${route.params.code}` : '/board');
    },
    { immediate: true },
  );
};
