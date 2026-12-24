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

// Percent escapes decoded, or the text as written when it holds one that is not valid.
const decode = (text) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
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

/**
 * Resolves a relative Markdown link found in a ticket document or a wiki page to a board route, a wiki page, a project
 * file URL, an external URL or an in-page anchor. A wiki page's anchor is decoded, as an in-page one is, because it
 * becomes the hash of an address, which the router encodes itself.
 *
 * @param {string} href - The link as the Markdown wrote it.
 * @param {string} fromPath - The project-relative path of the file the link came from.
 * @param {string} root - The tickets root.
 * @returns {{ route?: string, doc?: string, wiki?: string, href?: string, external?: string, anchor?: string }} Where
 *   the link goes. `wiki` is the page's path under docs/wiki without .md.
 */
const resolveLink = (href, fromPath, root) => {
  if (href.startsWith('#')) return { anchor: decode(href.slice(1)) };
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return { external: href };

  const hash = href.indexOf('#');
  const target = decode(hash === -1 ? href : href.slice(0, hash));
  const anchor = hash === -1 ? '' : href.slice(hash + 1);

  const dir = fromPath.includes('/') ? fromPath.slice(0, fromPath.lastIndexOf('/')) : '';
  const path = normalize(target.startsWith('/') ? target : `${dir}/${target}`);

  const withAnchor = (r) => (anchor ? { ...r, anchor } : r);

  const ticket = ticketFileFor(root).exec(path);
  if (ticket) return withAnchor({ route: `/board/${ticket[1]}` });

  const doc = ticketDocFor(root).exec(path);
  if (doc) return withAnchor({ route: `/board/${doc[1]}`, doc: path });

  const wiki = /^docs\/wiki\/(.+)\.md$/.exec(path);
  if (wiki) return anchor ? { wiki: wiki[1], anchor: decode(anchor) } : { wiki: wiki[1] };

  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return { href: `/files/${encoded}${anchor ? `#${anchor}` : ''}` };
};

/**
 * Resolves an image source found in a ticket document: a relative one becomes a project file URL, an http or https one
 * stays as it is, and any other is refused.
 *
 * @param {string} src - The image source as the Markdown wrote it.
 * @param {string} fromPath - The project-relative path of the file the source came from.
 * @param {string} root - The tickets root.
 * @returns {string} The URL to load, or an empty string for a source the board will not load.
 */
const imageSource = (src, fromPath, root) => {
  const r = resolveLink(src, fromPath, root);
  if (r.href) return r.href;
  return r.external && /^https?:/i.test(r.external) ? r.external : '';
};

/**
 * Resolves the links and image sources of a ticket document against the file they came from.
 *
 * @returns {{
 *   resolveLink: typeof resolveLink,
 *   imageSource: typeof imageSource,
 * }} The link resolver and the image source resolver.
 */
export const useMarkdownLinks = () => {
  return { resolveLink, imageSource };
};
