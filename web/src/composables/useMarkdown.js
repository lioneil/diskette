import { h, onMounted, onScopeDispose, render, shallowRef, watch } from 'vue';
import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import { NavigationFailureType, isNavigationFailure, useRouter } from 'vue-router';
import MarkdownImageCaption from '@/components/document/MarkdownImageCaption.vue';
import { useDiagramTheme } from '@/composables/useDiagramTheme.js';
import { useHints } from '@/composables/useHints.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMarkdownLinks } from '@/composables/useMarkdownLinks.js';
import { useMarkdownTables } from '@/composables/useMarkdownTables.js';
import { useMentions } from '@/composables/useMentions.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTheme } from '@/composables/useTheme.js';
import { useWikiLinkSyntax } from '@/composables/useWikiLinkSyntax.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiRevisit } from '@/composables/useWikiRevisit.js';

const { markedWikiLinks, parse, slug } = useWikiLinkSyntax();

// marked with the hint extensions, so a template's comments and placeholders render as greyed hints, and with the one
// that marks each double-bracket link.
const markdown = new Marked(
  { gfm: true, async: false },
  { extensions: [...useHints().markedHints, ...markedWikiLinks] },
);

// What draws the double-bracket links, shared by every text and fetched for the first one that holds a link.
/** @type {import('vue').ShallowRef<ReturnType<typeof import('./useWikiLinkRender.js').useWikiLinkRender> | null>} */
const linkRender = shallowRef(null);
const loadLinkRender = async () => {
  try {
    const { useWikiLinkRender } = await import('@/composables/useWikiLinkRender.js');
    linkRender.value = useWikiLinkRender();
  } catch {
    // The brackets stay as text, and the next drawing asks again.
  }
};

const SAFE_EXTERNAL = /^(https?:|mailto:)/i;
// The message of the stub that stands in for the diagram engines the build leaves out (stubs/mermaid-unavailable.js).
const UNAVAILABLE = 'This diagram type is not available in the board.';

const { resolveLink, imageSource } = useMarkdownLinks();

const { mentionsIn } = useMentions();

// Puts each mention of a teammate in a span that colors it. Code is no mention, a link keeps its own text, and a hint
// stays gray, as in the editor.
const markMentions = (frag, handles) => {
  const walker = document.createTreeWalker(frag, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) {
    const text = /** @type {globalThis.Text} */ (walker.currentNode);
    if (!text.parentElement?.closest('code, pre, a, .editor-hint')) texts.push(text);
  }
  for (const text of texts) {
    // From the last, so the ranges before it keep their offsets.
    for (const { from, to } of mentionsIn(text.data, handles).reverse()) {
      const mention = text.splitText(from);
      mention.splitText(to - from);
      const span = document.createElement('span');
      span.className = 'markdown-mention';
      mention.replaceWith(span);
      span.append(mention);
    }
  }
};

// A leading YAML front matter block is data about the file, not part of its text.
const stripFrontmatter = (text) => {
  const m = /^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?/.exec(text);
  return m ? text.slice(m[0].length) : text;
};

// The words a heading is named by: a link in it counts as its label or name, so the anchor is the same before and after
// the link is drawn.
const headingWords = (heading) => {
  const copy = heading.cloneNode(true);
  for (const span of copy.querySelectorAll('[data-wiki-link]')) {
    const link = parse(span.dataset.wikiLink);
    span.textContent = link.label || link.name || link.heading;
  }
  return copy.textContent;
};

// What finds the element that has the focus again in a text drawn anew: a heading by its anchor, a link by its address
// and its place among the links to it.
const focusedIn = (el) => {
  const held = /** @type {HTMLElement | null} */ (document.activeElement);
  if (!held || !el.contains(held)) return null;
  const { anchor } = held.dataset;
  const href = held.getAttribute('href');
  if (anchor === undefined && href === null) return null;
  const selector = anchor === undefined ? `a[href="${CSS.escape(href)}"]` : `[data-anchor="${CSS.escape(anchor)}"]`;
  return { selector, at: [...el.querySelectorAll(selector)].indexOf(held) };
};

// Focuses an element without moving the page. A heading takes the focus only once it has a tab index.
const focusAgain = (element) => {
  if (!element) return;
  if (element.dataset.anchor !== undefined) element.tabIndex = -1;
  element.focus({ preventScroll: true });
};

const dark = () => {
  const set = document.documentElement.dataset.theme;
  return set ? set === 'dark' || set === 'retro-dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
};

// The board's color tokens as they resolve now. A custom property keeps the text it was written with, so each one is
// set as the color of a hidden probe and read back from the browser as a concrete rgb() color.
const tokens = () => {
  const style = getComputedStyle(document.documentElement);
  const probe = document.createElement('span');
  probe.hidden = true;
  document.body.append(probe);
  const read = (name) => {
    probe.style.color = style.getPropertyValue(name).trim();
    return getComputedStyle(probe).color;
  };
  try {
    return {
      primary: read('--primary'),
      primarySoft: read('--primary-soft'),
      text: read('--text'),
      surface: read('--surface'),
      onAccent: read('--on-accent'),
    };
  } finally {
    probe.remove();
  }
};

// Mermaid's initialize is global and outside its render queue, so each initialize and render pair runs in turn.
/** @type {Promise<unknown>} */
let queue = Promise.resolve();
/**
 * @template T
 * @param {() => Promise<T>} task - The work to run once the earlier work has settled.
 * @returns {Promise<T>} The task's result.
 */
const inTurn = (task) => {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
};

/**
 * Renders the Markdown of a ticket file or a wiki page into host. The text can hold raw HTML, so the output is sanitized
 * before it is inserted. Links and images are then resolved against the file the text came from: a link to a ticket, one
 * of its documents or a wiki page navigates inside the app, a link to a project file opens that file, and only http,
 * https and mailto links leave the app. Any other scheme becomes plain text. In a wiki page, which gives `pages`, a link
 * to a page that is not among them becomes plain text too, and a link to a ticket opens it over the current address. A
 * table wider than its column can be focused and scrolled from the keyboard. With `captions`, an image that has a
 * description shows it underneath, as text. With `mentions`, each `@handle` of a teammate outside code and links is
 * colored. A double-bracket link shows as its source until what it needs has loaded; a link to a missing page opens the
 * New page dialog for a writer and does nothing for anyone else.
 *
 * @param {{ source: string, path: string, root: string, pages?: string[] | null, captions?: boolean,
 *   mentions?: boolean }} props - The Markdown text, the path of the file it came from, the tickets root, the paths of
 *   the wiki's pages when the text is a wiki page, whether images show their descriptions, and whether mentions of the
 *   team are colored.
 * @param {import('vue').Ref<globalThis.HTMLElement | null>} host - The element the Markdown is rendered into.
 * @returns {{
 *   onClick: (e: globalThis.MouseEvent) => void,
 * }} The click handler for host, which follows a link to a board route or an anchor inside the app.
 */
export const useMarkdown = (props, host) => {
  const router = useRouter();
  const tables = useMarkdownTables();
  const { routeFor } = useWikiPages();
  const { revisit } = useWikiRevisit();
  const { meta } = useMeta();
  const handles = () => (props.mentions ? (meta.value?.team.map((member) => member.handle) ?? []) : []);
  let turn = 0;
  let diagram = 0;

  // Points a link at an address of the app, which onClick follows without a page load.
  const routeTo = (a, location) => {
    const to = router.resolve(location);
    a.setAttribute('href', to.href);
    a.dataset.route = to.fullPath;
    a.removeAttribute('target');
  };

  // Puts a link's content in plain text in its place, and returns the element that holds it.
  const disarm = (a) => {
    const span = a.ownerDocument.createElement('span');
    span.className = 'markdown-inert-link';
    span.append(...a.childNodes);
    a.replaceWith(span);
    return span;
  };

  // A wiki page's address already names the page, so a ticket opens over it through the query. The router's current
  // route is read only for a wiki page.
  const ticketLocation = (r) => {
    const query = r.doc ? { doc: r.doc } : {};
    if (!props.pages) return { path: r.route, query };
    return { path: router.currentRoute.value.path, query: { ticket: r.route.split('/').pop(), ...query } };
  };

  const rewriteLinks = (frag) => {
    for (const a of frag.querySelectorAll('a[href]')) {
      const r = resolveLink(a.getAttribute('href'), props.path, props.root);
      if (r.route) {
        routeTo(a, ticketLocation(r));
        if (props.pages) a.dataset.ticket = r.route.split('/').pop();
      } else if (r.wiki) {
        if (props.pages && !props.pages.includes(r.wiki)) disarm(a).title = 'Page not found';
        else routeTo(a, { path: routeFor(r.wiki), hash: r.anchor ? `#${r.anchor}` : '' });
      } else if (r.href) {
        a.setAttribute('href', r.href);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
      } else if (r.external && SAFE_EXTERNAL.test(r.external)) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
      } else if (r.external) {
        disarm(a);
      } else {
        a.dataset.jump = r.anchor;
      }
    }
  };

  const rewriteImages = (frag) => {
    for (const img of frag.querySelectorAll('img[src]')) {
      const src = imageSource(img.getAttribute('src'), props.path, props.root);
      if (src) img.setAttribute('src', src);
      else img.removeAttribute('src');
      img.setAttribute('loading', 'lazy');
    }
  };

  // Headings carry the anchor that a link to #heading names. It is a data attribute, not an id, so
  // two documents on one page never share an id.
  const anchorHeadings = (frag) => {
    const seen = new Map();
    for (const h of frag.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      const base = slug(headingWords(h));
      const n = seen.get(base) || 0;
      seen.set(base, n + 1);
      h.dataset.anchor = n ? `${base}-${n}` : base;
    }
  };

  // A table scrolls sideways inside its own wrapper, so a wide one never widens the page.
  const wrapTables = (frag) => {
    for (const table of frag.querySelectorAll('table')) {
      const wrapper = table.ownerDocument.createElement('div');
      wrapper.className = 'markdown-table';
      table.replaceWith(wrapper);
      wrapper.append(table);
    }
  };

  /** @type {HTMLElement[]} */
  let figures = [];
  const dropCaptions = () => {
    for (const figure of figures) render(null, figure);
    figures = [];
  };

  // Runs after the headings are named, so a description is no part of an anchor.
  const captionImages = (el) => {
    for (const img of el.querySelectorAll('img')) {
      const text = (img.getAttribute('alt') ?? '').trim();
      const figure = document.createElement('span');
      figure.className = 'markdown-figure';
      img.replaceWith(figure);
      figure.append(img);
      if (text) render(h(MarkdownImageCaption, { text }), figure);
      figures.push(figure);
    }
  };

  // Mermaid is large, so it loads only when the text holds a diagram.
  const renderDiagrams = async (el, mine) => {
    const blocks = [...el.querySelectorAll('code.language-mermaid')];
    if (!blocks.length) return;
    const { default: mermaid } = await import('mermaid');
    if (mine !== turn) return;
    // The layout is dagre because Mermaid's own default is ELK, which the build leaves out.
    const base = /** @type {import('mermaid').MermaidConfig} */ ({
      startOnLoad: false,
      securityLevel: 'strict',
      layout: 'dagre',
      suppressErrorRendering: true,
    });
    for (const code of blocks) {
      try {
        const id = `markdown-diagram-${++diagram}`;
        const result = await inTurn(async () => {
          if (mine !== turn) return null;
          // Board options override the theme a diagram picks for itself, so such a diagram gets the base options only.
          const parsed = await mermaid.parse(code.textContent, { suppressErrors: true });
          mermaid.initialize(parsed && parsed.config?.theme ? base : { ...base, ...useDiagramTheme(tokens(), dark()) });
          return mermaid.render(id, code.textContent);
        });
        if (mine !== turn || !result) return;
        const { svg } = result;
        const fig = document.createElement('div');
        fig.className = 'markdown-diagram';
        fig.innerHTML = svg;
        (code.closest('pre') || code).replaceWith(fig);
      } catch (err) {
        // A diagram that does not parse stays as its source. One whose engine the board leaves out says so.
        if (mine !== turn) return;
        if (err?.message === UNAVAILABLE) {
          const note = document.createElement('p');
          note.className = 'markdown-diagram-note';
          note.textContent = UNAVAILABLE;
          (code.closest('pre') || code).after(note);
        }
      }
    }
  };

  // What a double-bracket link points at once it is found.
  const wikiTargets = {
    page: (a, path, anchor) => routeTo(a, { path: routeFor(path), hash: anchor ? `#${anchor}` : '' }),
    ticket: (a, code) => {
      routeTo(a, ticketLocation({ route: `/board/${code}` }));
      if (props.pages) a.dataset.ticket = code;
    },
    heading: (a, anchor) => {
      a.setAttribute('href', `#${anchor}`);
      a.dataset.jump = anchor;
    },
  };

  const drawWikiLinks = (frag) => {
    if (!frag.querySelector('[data-wiki-link]')) return;
    if (linkRender.value) linkRender.value.draw(frag, props.path, wikiTargets);
    else loadLinkRender();
  };

  // The text as it was last drawn, before its captions and diagrams.
  let drawn = '';

  // With onlyIfChanged, a text that would come out as it is on screen is left alone, with its selection and focus.
  const paint = ({ onlyIfChanged = false } = {}) => {
    const el = host.value;
    if (!el) return;
    const dirty = /** @type {string} */ (markdown.parse(stripFrontmatter(props.source)));
    const frag = DOMPurify.sanitize(dirty, {
      RETURN_DOM_FRAGMENT: true,
      FORBID_TAGS: ['style', 'form', 'video', 'audio', 'source'],
      FORBID_ATTR: [
        'style',
        'srcset',
        'data-route',
        'data-jump',
        'data-anchor',
        'data-ticket',
        'data-wiki-new',
        'data-wiki-inert',
      ],
    });
    rewriteLinks(frag);
    rewriteImages(frag);
    anchorHeadings(frag);
    wrapTables(frag);
    drawWikiLinks(frag);
    if (props.mentions) markMentions(frag, handles());
    const html = Array.from(
      frag.childNodes,
      (node) => /** @type {Element} */ (node).outerHTML ?? node.textContent,
    ).join('');
    if (onlyIfChanged && html === drawn) return;
    drawn = html;
    const mine = ++turn;
    const focused = onlyIfChanged ? focusedIn(el) : null;
    dropCaptions();
    el.replaceChildren(frag);
    if (focused) focusAgain(el.querySelectorAll(focused.selector)[focused.at]);
    if (props.captions) captionImages(el);
    tables.observe(el);
    renderDiagrams(el, mine);
  };

  // Follows a link to an address of the app. A ticket over a wiki page keeps the address's heading, which is read at
  // the click because it changes without a repaint. The router drops a push to the address that is open, and a link to
  // a heading of the open page changes no path, so the wiki is told that such a link was followed.
  const follow = async (a) => {
    let to = a.dataset.route;
    if (a.dataset.ticket) {
      const { path, query } = router.resolve(to);
      to = { path, query, hash: router.currentRoute.value.hash };
    }
    const from = router.currentRoute.value.path;
    const failure = await router.push(to);
    const { path, hash } = router.currentRoute.value;
    const isHeading = !failure && !a.dataset.ticket && path === from && hash;
    if (isHeading || (props.pages && isNavigationFailure(failure, NavigationFailureType.duplicated))) revisit();
  };

  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a');
    if (!a || !host.value.contains(a)) return;
    const { route, jump, wikiNew, wikiInert } = a.dataset;
    if (route) {
      e.preventDefault();
      follow(a);
    } else if (jump !== undefined) {
      e.preventDefault();
      const name = CSS.escape(jump);
      const target = host.value.querySelector(`[data-anchor="${name}"], [id="${name}"]`);
      target?.scrollIntoView({ block: 'start' });
      focusAgain(target);
    } else if (wikiNew !== undefined || wikiInert !== undefined) {
      e.preventDefault();
      if (wikiNew !== undefined) linkRender.value.create(wikiNew);
    }
  };

  // The system theme is tracked by no ref, so its changes come from the media query, and count only while the board follows it.
  const { theme } = useTheme();
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  // A theme change only matters to a view that holds a diagram.
  const repaintDiagrams = () => {
    if (host.value?.querySelector('.markdown-diagram, code.language-mermaid')) paint();
  };
  const onSchemeChange = () => {
    if (theme.value === 'system') repaintDiagrams();
  };

  onMounted(() => {
    paint();
    scheme.addEventListener('change', onSchemeChange);
  });
  // The pages and the current path are part of a wiki page's links. They are compared as one text, so a list that loads
  // again with the same paths does not repaint.
  const linked = () => (props.pages ? JSON.stringify([props.pages, router.currentRoute.value.path]) : '');
  // The team is compared as one text too.
  const teammates = () => handles().join();
  watch([() => props.source, () => props.path, () => props.root, linked, teammates], () => paint());
  // What the double-bracket links are drawn from, for a text that holds any.
  watch(
    () => (props.source.includes('[[') ? linkRender.value?.signature.value : undefined),
    () => paint({ onlyIfChanged: true }),
  );
  watch(theme, repaintDiagrams);
  // A gap in the live events can be why the code that draws the links did not load.
  watch(useLiveUpdates().reloaded, () => {
    if (!linkRender.value && props.source.includes('[[')) paint({ onlyIfChanged: true });
  });
  onScopeDispose(() => {
    turn++;
    dropCaptions();
    scheme.removeEventListener('change', onSchemeChange);
  });

  return { onClick };
};
