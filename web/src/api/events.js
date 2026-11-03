// Opens the live event stream. EventSource reconnects on its own after an error.
export const openEvents = (onEvent, onOpen, onError) => {
  const es = new EventSource('/api/v1/events');
  es.onopen = () => onOpen?.();
  es.onerror = (e) => onError?.(e);
  es.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data));
    } catch {
      // a frame that is not JSON carries nothing to act on
    }
  };
  return es;
};
