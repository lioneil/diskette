// Takes the four Board pictures of docs/assets/img/screenshots/ from a running board of the Inkwell demo project, which
// docs/dev/done/DEV-0241/inkwell-seed.sh builds.
//
//   node capture-board.mjs <board-url> <output-folder>
//
// Each is 1440 by 900 at device scale 1, with today pinned to 2026-12-09 and the Backlog lane collapsed. Reports, Wiki
// and Chat are shown as ordinary sidebar links: the Coming Soon label goes, and their rows join the main nav.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [base, folder] = process.argv.slice(2);
const SHOTS = {
  'board.png': 'retro-light',
  'board-light.png': 'light',
  'board-dark.png': 'dark',
  'board-retro-dark.png': 'retro-dark',
};
const port = 9334;

const seed = (theme) => `(() => {
  localStorage.setItem('diskette.theme', ${JSON.stringify(theme)});
  const RealDate = Date;
  const offset = new RealDate('2026-12-09T10:00:00').getTime() - RealDate.now();
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(RealDate.now() + offset);
    }
    static now() {
      return RealDate.now() + offset;
    }
  };
  // The board takes today from the server, so the sprint would read as late
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (...args) => {
    const response = await realFetch(...args);
    if (!response.url.endsWith('/api/v1/meta')) return response;
    const meta = await response.json();
    return new Response(JSON.stringify({ ...meta, today: '2026-12-09' }), { status: response.status, headers: response.headers });
  };
})();`;

const prepare = `(async () => {
  const label = document.querySelector('.sidebar-section-label');
  const group = label.nextElementSibling;
  const nav = document.querySelector('nav[aria-label="Views"]');
  for (const row of [...group.children]) {
    row.classList.remove('nav-row-disabled');
    row.removeAttribute('aria-disabled');
    row.removeAttribute('title');
    row.querySelectorAll('.sidebar-nav-art-muted').forEach((art) => art.classList.remove('sidebar-nav-art-muted'));
    nav.appendChild(row);
  }
  label.remove();
  group.remove();
  const collapse = [...document.querySelectorAll('button')].find((b) => /^Collapse.*Backlog/i.test(b.getAttribute('aria-label') ?? ''));
  collapse?.click();
  await new Promise((resolve) => setTimeout(resolve, 600));
  document.activeElement?.blur();
  return JSON.stringify({
    nav: [...nav.children].map((row) => row.textContent.trim()),
    theme: document.documentElement.dataset.theme,
    lateSprint: Boolean(document.querySelector('.sprint-chip-icon-late')),
    comingSoon: /coming soon/i.test(document.body.innerText),
    backlogCollapsed: Boolean(collapse),
  });
})()`;

const profile = mkdtempSync(join(tmpdir(), 'diskette-capture-'));
const chrome = spawn(
  'google-chrome',
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' },
);
const exited = new Promise((resolve) => chrome.once('exit', resolve));

try {
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      page = targets.find((t) => t.type === 'page');
    } catch {}
    if (!page) await sleep(200);
  }
  if (!page) throw new Error('Chrome did not open a page');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let next = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (!pending.has(msg.id)) return;
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++next;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const [file, theme] of Object.entries(SHOTS)) {
    await send('Storage.clearDataForOrigin', { origin: new URL(base).origin, storageTypes: 'local_storage' });
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: seed(theme) });
    await send('Page.navigate', { url: new URL('/board', base).href });
    await sleep(3000);
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: prepare, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    console.log(file, result.value);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(folder, file), Buffer.from(data, 'base64'));
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }
  // Closing through the protocol ends Chrome's helper processes too, which still write to the profile after a kill
  await Promise.race([send('Browser.close'), exited]);
} finally {
  await Promise.race([exited, sleep(3000)]);
  chrome.kill();
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
