// Captures one page of a running diskette board in headless Chrome over the DevTools protocol.
//
//   node capture.mjs <url> <out.png> <storage.json>
//
// The viewport is 1440 by 900 CSS px at device scale 2. Each key of storage.json is set in localStorage before the page
// loads; a value that is not a string is stored as JSON.
// Reports, Wiki and Chat are shown as ordinary sidebar links: the Coming Soon label goes, and their rows join the main nav.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [url, out, storageFile] = process.argv.slice(2);
const storage = JSON.parse(readFileSync(storageFile, 'utf8'));
const seed = Object.entries(storage)
  .map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(typeof value === 'string' ? value : JSON.stringify(value))});`)
  .join('\n');
const port = 9333;
const profile = mkdtempSync(join(tmpdir(), 'diskette-capture-'));
const chrome = spawn(
  'google-chrome',
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' },
);

const promote = `(() => {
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
  document.activeElement?.blur();
  return [...nav.children].map((row) => row.textContent.trim()).join(', ');
})()`;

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
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: seed });
  await send('Page.navigate', { url });
  await sleep(4000);
  const { result } = await send('Runtime.evaluate', { expression: promote, returnByValue: true });
  console.log('nav:', result.value);
  await sleep(500);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(data, 'base64'));
  console.log('wrote', out);
  ws.close();
} finally {
  chrome.kill();
}
