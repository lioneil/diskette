// @vitest-environment happy-dom
import { computed, createApp, h, reactive } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { useControlHint } from '@/composables/useControlHint.js';
import { useControlId } from '@/composables/useControlId.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';

let app;
const host = document.createElement('div');

// Runs the setup inside a mounted component, which gives useId and useAttrs an instance, and returns what the setup returns.
function setupIn(setup, attrs = {}) {
  let result;
  const Probe = {
    setup() {
      result = setup();
      return () => h('div');
    },
  };
  app = createApp({ render: () => h(Probe, attrs) });
  app.mount(host);
  return result;
}

afterEach(() => app?.unmount());

describe('useErrorMessages', () => {
  it('collects a single message', () => {
    const { messages, isInvalid } = setupIn(() => useErrorMessages(reactive({ errorMessages: 'A' })));
    expect(messages.value).toEqual(['A']);
    expect(isInvalid.value).toBe(true);
  });

  it('drops the empty messages', () => {
    const { messages } = setupIn(() => useErrorMessages(reactive({ errorMessages: ['A', '', 'B'] })));
    expect(messages.value).toEqual(['A', 'B']);
  });

  it('has no messages for an empty string', () => {
    const { messages, isInvalid } = setupIn(() => useErrorMessages(reactive({ errorMessages: '' })));
    expect(messages.value).toEqual([]);
    expect(isInvalid.value).toBe(false);
  });

  it('follows a change to the messages', () => {
    const props = reactive({ errorMessages: '' });
    const { isInvalid } = setupIn(() => useErrorMessages(props));
    props.errorMessages = 'A';
    expect(isInvalid.value).toBe(true);
  });
});

describe('useControlHint', () => {
  it('has no hint for an empty string', () => {
    const { hasHint } = setupIn(() => useControlHint(reactive({ hint: '' })));
    expect(hasHint.value).toBe(false);
  });

  it('has a hint for text', () => {
    const { hasHint } = setupIn(() => useControlHint(reactive({ hint: 'Short' })));
    expect(hasHint.value).toBe(true);
  });
});

describe('useDescribedBy', () => {
  const ids = { hintId: 'hint-1', errorId: 'error-1' };

  it('describes the control by its errors while it is invalid', () => {
    const { describedBy, showsHint } = useDescribedBy({
      ...ids,
      hasHint: computed(() => true),
      isInvalid: computed(() => true),
    });
    expect(describedBy.value).toBe('error-1');
    expect(showsHint.value).toBe(false);
  });

  it('describes the control by its hint when only a hint exists', () => {
    const { describedBy, showsHint } = useDescribedBy({
      ...ids,
      hasHint: computed(() => true),
      isInvalid: computed(() => false),
    });
    expect(describedBy.value).toBe('hint-1');
    expect(showsHint.value).toBe(true);
  });

  it('describes nothing with neither a hint nor an error', () => {
    const { describedBy, showsHint } = useDescribedBy({
      ...ids,
      hasHint: computed(() => false),
      isInvalid: computed(() => false),
    });
    expect(describedBy.value).toBeUndefined();
    expect(showsHint.value).toBe(false);
  });
});

describe('useControlId', () => {
  it('returns the id the consumer passed', () => {
    const { controlId } = setupIn(() => useControlId(), { id: 'name-1' });
    expect(controlId.value).toBe('name-1');
  });

  it('generates an id when none is passed', () => {
    const { controlId } = setupIn(() => useControlId());
    expect(controlId.value).toEqual(expect.any(String));
    expect(controlId.value.length).toBeGreaterThan(0);
  });
});
