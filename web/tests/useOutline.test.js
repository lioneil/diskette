// @vitest-environment happy-dom
import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOutline } from '@/composables/useOutline.js';

describe('the outline', () => {
  afterEach(() => vi.restoreAllMocks());

  it('groups the headings of a document under its kind and file name', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.innerHTML = `
      <div id="body"><article data-kind="spec">
        <div class="dk-md" data-path="docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md">
          <h1>Show the active sprint on the web board</h1><h2>Summary</h2><h2>Decisions</h2>
        </div>
      </article></div>`;
    const scope = effectScope();
    const outline = scope.run(() => useOutline(() => document.getElementById('body')));
    expect(outline.headings.value.map((h) => h.text)).toEqual([
      'Show the active sprint on the web board',
      'Summary',
      'Decisions',
    ]);
    expect(outline.groups.value).toEqual([
      { label: 'Spec', file: 'DEV-0033-spec-show-the-active-sprint-on-the-web-board.md', items: [0, 1, 2] },
    ]);
    scope.stop();
  });
});
