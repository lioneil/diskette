import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

// The left edge drags, and with focus the arrow keys step it. The width is kept in this browser.
export function useResizablePanel(panel, { storageKey, min, initial, gap }) {
  function stored() {
    try {
      return Number(localStorage.getItem(storageKey)) || initial;
    } catch {
      return initial;
    }
  }

  const viewport = ref(window.innerWidth);
  const max = computed(() => Math.max(min, viewport.value - gap));
  const wanted = ref(stored());
  const width = computed(() => Math.round(Math.max(min, Math.min(max.value, wanted.value))));
  const dragging = ref(false);
  let dragRight = 0;
  let grabbed = 0;

  function setWidth(w, save) {
    wanted.value = Math.max(min, Math.min(max.value, w));
    if (!save) return;
    try {
      localStorage.setItem(storageKey, String(width.value));
    } catch {
      // storage unavailable: the width lasts until the page closes
    }
  }

  function onDown(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = panel.value.getBoundingClientRect();
    dragRight = rect.right;
    // keep the edge under the pointer at the spot where it was grabbed
    grabbed = e.clientX - rect.left;
    dragging.value = true;
    document.body.classList.add('dk-resizing');
  }

  function onMove(e) {
    if (dragging.value) setWidth(dragRight - (e.clientX - grabbed), false);
  }

  function onUp() {
    if (!dragging.value) return;
    dragging.value = false;
    document.body.classList.remove('dk-resizing');
    setWidth(width.value, true);
  }

  function onResizeKey(e) {
    const step = e.shiftKey ? 96 : 24;
    if (e.key === 'ArrowLeft') setWidth(width.value + step, true);
    else if (e.key === 'ArrowRight') setWidth(width.value - step, true);
    else if (e.key === 'Home') setWidth(min, true);
    else if (e.key === 'End') setWidth(max.value, true);
    else return;
    e.preventDefault();
  }

  const onWindowResize = () => {
    viewport.value = window.innerWidth;
  };

  onMounted(() => {
    window.addEventListener('resize', onWindowResize);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('resize', onWindowResize);
    document.body.classList.remove('dk-resizing');
  });

  return { width, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth };
}
