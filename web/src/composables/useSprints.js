import { ref } from 'vue';
import { listSprints } from '@/api/sprints.js';

// The project's sprints, loaded once and shared by the drawer's Sprint menu and the New ticket modal, which offer the
// planned and active ones. A failed load is tried again by the next call.
const sprints = ref([]);
let loading = null;

function loadSprints() {
  loading ??= listSprints()
    .then((list) => {
      sprints.value = list;
    })
    .catch(() => {
      loading = null;
    });
  return loading;
}

export function useSprints() {
  return { sprints, loadSprints };
}
