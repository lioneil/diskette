// @vitest-environment happy-dom
import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useOutline } from '@/composables/useOutline.js';

describe('the outline', () => {
  afterEach(() => {
    useDrawerCollapse().expand('comments');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('groups the headings of a document under its kind and file name', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.innerHTML = `
      <div id="body"><article data-kind="spec">
        <div class="markdown" data-path="docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md">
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

  it('disconnects the observer and removes the scroll listener when the scope stops', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const disconnect = vi.fn();
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe() {}
        disconnect = disconnect;
      },
    );
    document.body.innerHTML =
      '<div id="body"><article data-kind="spec"><div class="markdown"><h1>Title</h1></div></article></div>';
    const body = document.getElementById('body');
    const add = vi.spyOn(body, 'addEventListener');
    const remove = vi.spyOn(body, 'removeEventListener');
    const scope = effectScope();
    scope.run(() => useOutline(() => body));
    const added = add.mock.calls.find(([type]) => type === 'scroll')[1];
    disconnect.mockClear();
    scope.stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith('scroll', added);
  });

  it('expands the collapsed section that holds a picked heading', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.innerHTML =
      '<div id="body"><section data-section="comments"><div class="markdown"><h2>One</h2></div></section></div>';
    const { isCollapsed, toggle } = useDrawerCollapse();
    toggle('comments');
    const scope = effectScope();
    const outline = scope.run(() => useOutline(() => document.getElementById('body')));
    outline.go(0);
    expect(isCollapsed('comments')).toBe(false);
    scope.stop();
  });

  it('does not expand a section for a heading outside one', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.innerHTML =
      '<div id="body"><div class="markdown"><h2>One</h2></div><section data-section="comments"></section></div>';
    const { isCollapsed, toggle } = useDrawerCollapse();
    toggle('comments');
    const scope = effectScope();
    const outline = scope.run(() => useOutline(() => document.getElementById('body')));
    outline.go(0);
    expect(isCollapsed('comments')).toBe(true);
    scope.stop();
  });
});
