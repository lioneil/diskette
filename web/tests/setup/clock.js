// Vue's `createInvoker` in @vue/runtime-dom skips a listener for an event stamped no later than the millisecond the
// listener was attached, to ignore an event that reaches a listener added while that event was being dispatched. A
// test that mounts and dispatches straight away can do both in one millisecond, which a person never can, and then the
// event misses a listener on some runs only. Each read of the clock returns a later millisecond than the read before
// it, so time always passes between a mount and the next event. Fake timers replace `Date` with a frozen clock, so a
// test under them advances time between a mount and the event it dispatches.
const realNow = Date.now.bind(Date);
let last = 0;
Date.now = () => (last = Math.max(realNow(), last + 1));
