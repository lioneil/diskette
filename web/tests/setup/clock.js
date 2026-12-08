// Vue skips a listener for an event stamped in the same millisecond the listener was attached, to ignore an event that
// reaches a listener added while that event was being dispatched. A test that mounts and dispatches straight away can
// do both in one millisecond, which a person never can, and then the event misses a listener on some runs only. Each
// read of the clock returns a later millisecond than the read before it, so time always passes between a mount and the
// next event.
const now = Date.now.bind(Date);
let last = 0;
Date.now = () => (last = Math.max(now(), last + 1));
