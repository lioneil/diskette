import { onMounted, onScopeDispose, watch } from 'vue';
import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import { useRouter } from 'vue-router';
import { useDiagramTheme } from '@/composables/useDiagramTheme.js';
import { useHints } from '@/composables/useHints.js';
import { useTheme } from '@/composables/useTheme.js';

// marked with the hint extensions, so a template's comments and placeholders render as greyed hints.
const markdown = new Marked({ gfm: true, async: false }, { extensions: useHints().markedHints });

const SAFE_EXTERNAL = /^(https?:|mailto:)/i;
// The message of the stub that stands in for the diagram engines the build leaves out (stubs/mermaid-unavailable.js).
const UNAVAILABLE = 'This diagram type is not available in the board.';

const CODE = '([A-Za-z][A-Za-z0-9]*-\\d+)';

const escapeRegExp = (s) => {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const trimSlashes = (s) => {
  return s.replace(/^\/+|\/+$/g, '');
};

// The path prefix for a tickets root; a project rooted at its folder has none.
const prefixFor = (root) => {
  const trimmed = trimSlashes(root);
  return trimmed === '' || trimmed === '.' ? '' : `${escapeRegExp(trimmed)}/`;
};

// <root>/<column>/<CODE>/<CODE>-ticket-<slug>.md
const ticketFileFor = (root) => {
  return new RegExp(`^${prefixFor(root)}[^/]+/${CODE}/\\1-ticket-.+\\.md$`);
};

// <root>/<column>/<CODE>/<file>.md, any document that belongs to a ticket.
// A local-kind document sits one folder deeper: <root>/<column>/<CODE>/<kind>/<file>.md.
const ticketDocFor = (root) => {
  return new RegExp(`^${prefixFor(root)}[^/]+/${CODE}/(?:[^/]+/)?[^/]+\\.md$`);
};

// POSIX join and normalize. Parent segments that climb above the start are dropped.
const normalize = (path) => {
  const out = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
};

// Resolves a relative Markdown link found in a ticket document to a board route, a project file URL,
// an external URL or an in-page anchor.
const resolveLink = (href, fromPath, root) => {
  if (href.startsWith('#')) {
    let fragment = href.slice(1);
    try {
      fragment = decodeURIComponent(fragment);
    } catch {
      /* keep the raw text */
    }
    return { anchor: fragment };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return { external: href };

  const hash = href.indexOf('#');
  let target = hash === -1 ? href : href.slice(0, hash);
  const anchor = hash === -1 ? '' : href.slice(hash + 1);
  try {
    target = decodeURIComponent(target);
  } catch {
    /* keep the raw text */
  }

  const dir = fromPath.includes('/') ? fromPath.slice(0, fromPath.lastIndexOf('/')) : '';
  const path = normalize(target.startsWith('/') ? target : `${dir}/${target}`);

  const withAnchor = (r) => (anchor ? { ...r, anchor } : r);

  const ticket = ticketFileFor(root).exec(path);
  if (ticket) return withAnchor({ route: `/board/${ticket[1]}` });

  const doc = ticketDocFor(root).exec(path);
  if (doc) return withAnchor({ route: `/board/${doc[1]}`, doc: path });

  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return { href: `/files/${encoded}${anchor ? `#${anchor}` : ''}` };
};

// A leading YAML front matter block is data about the file, not part of its text.
const stripFrontmatter = (text) => {
  const m = /^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?/.exec(text);
  return m ? text.slice(m[0].length) : text;
};

const slug = (text) => {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s+/g, '-');
};

const dark = () => {
  const set = document.documentElement.dataset.theme;
  return set ? set === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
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
 * Renders the Markdown of a ticket file into host. The text can hold raw HTML, so the output is sanitized before it is
 * inserted. Links and images are then resolved against the file the text came from: a link to a ticket or one of its
 * documents navigates inside the app, a link to a project file opens that file, and only http, https and mailto links
 * leave the app. Any other scheme becomes plain text.
 *
 * @param {{ source: string, path: string, root: string }} props - The Markdown text, the path of the file it came from,
 *   and the tickets root.
 * @param {import('vue').Ref<globalThis.HTMLElement | null>} host - The element the Markdown is rendered into.
 * @returns {{
 *   onClick: (e: globalThis.MouseEvent) => void,
 * }} The click handler for host, which follows a link to a board route or an anchor inside the app.
 */
export const useMarkdown = (props, host) => {
  const router = useRouter();
  let turn = 0;
  let diagram = 0;

  const rewriteLinks = (frag) => {
    for (const a of frag.querySelectorAll('a[href]')) {
      const r = resolveLink(a.getAttribute('href'), props.path, props.root);
      if (r.route) {
        const to = router.resolve({ path: r.route, query: r.doc ? { doc: r.doc } : {} });
        a.setAttribute('href', to.href);
        a.dataset.route = to.fullPath;
        a.removeAttribute('target');
      } else if (r.href) {
        a.setAttribute('href', r.href);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
      } else if (r.external && SAFE_EXTERNAL.test(r.external)) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
      } else if (r.external) {
        const span = a.ownerDocument.createElement('span');
        span.className = 'markdown-inert-link';
        span.append(...a.childNodes);
        a.replaceWith(span);
      } else {
        a.dataset.jump = r.anchor;
      }
    }
  };

  const rewriteImages = (frag) => {
    for (const img of frag.querySelectorAll('img[src]')) {
      const r = resolveLink(img.getAttribute('src'), props.path, props.root);
      if (r.href) img.setAttribute('src', r.href);
      else if (!(r.external && /^https?:/i.test(r.external))) img.removeAttribute('src');
      img.setAttribute('loading', 'lazy');
    }
  };

  // Headings carry the anchor that a link to #heading names. It is a data attribute, not an id, so
  // two documents on one page never share an id.
  const anchorHeadings = (frag) => {
    const seen = new Map();
    for (const h of frag.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      const base = slug(h.textContent);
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

  const paint = () => {
    const el = host.value;
    if (!el) return;
    const mine = ++turn;
    const dirty = /** @type {string} */ (markdown.parse(stripFrontmatter(props.source)));
    const frag = DOMPurify.sanitize(dirty, {
      RETURN_DOM_FRAGMENT: true,
      FORBID_TAGS: ['style', 'form', 'video', 'audio', 'source'],
      FORBID_ATTR: ['style', 'srcset', 'data-route', 'data-jump', 'data-anchor'],
    });
    rewriteLinks(frag);
    rewriteImages(frag);
    anchorHeadings(frag);
    wrapTables(frag);
    el.replaceChildren(frag);
    renderDiagrams(el, mine);
  };

  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a');
    if (!a || !host.value.contains(a)) return;
    if (a.dataset.route) {
      e.preventDefault();
      router.push(a.dataset.route);
    } else if (a.dataset.jump !== undefined) {
      e.preventDefault();
      const name = CSS.escape(a.dataset.jump);
      host.value.querySelector(`[data-anchor="${name}"], [id="${name}"]`)?.scrollIntoView({ block: 'start' });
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
  watch(() => [props.source, props.path, props.root], paint);
  watch(theme, repaintDiagrams);
  onScopeDispose(() => {
    turn++;
    scheme.removeEventListener('change', onSchemeChange);
  });

  return { onClick };
};
