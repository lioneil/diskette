import { effectScope, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

// The watcher is shared by every caller, so it runs once, in a detached scope that no component's unmount stops.
/** @type {import('vue').EffectScope | undefined} */
let scope;

/**
 * Creates the watcher on the shared state, once, inside the detached scope.
 *
 * @param {import('vue-router').Router} router - The router that replaces the address.
 * @param {import('vue-router').RouteLocationNormalizedLoaded} route - The current route.
 */
const wire = (router, route) => {
  const { isUsingSprints } = useSprintsSetting();
  const { view } = useCurrentView();
  watch(
    [isUsingSprints, view],
    ([isOn, current]) => {
      if (!isOn && current === 'planning') router.replace(route.params.code ? `/board/${route.params.code}` : '/board');
    },
    { immediate: true },
  );
};

/**
 * Sends the Planning page to the board while the project uses no sprints, keeping the open ticket in the address. It
 * acts when the page loads and again when sprints are turned off while the page is open. Only the path is kept. The
 * first call, from the Planning page's setup, gives the router and the route the watcher keeps using.
 */
export const usePlanningRedirect = () => {
  if (!scope) {
    const router = useRouter();
    const route = useRoute();
    scope = effectScope(true);
    scope.run(() => wire(router, route));
  }
};
