// The server's API. Every call throws an Error with the API's message and hint, and for a conflict the ticket file's
// current hash and content.

async function fail(res) {
  const body = await res.json().catch(() => ({}));
  const info = body.error || {};
  const err = new Error(info.message || `HTTP ${res.status}`);
  err.hint = info.hint || '';
  err.code = info.code || '';
  err.status = res.status;
  err.hash = info.hash || '';
  err.content = info.content || '';
  return err;
}

export async function request(url, init) {
  let res;
  try {
    res = await fetch(url, init);
  } catch {
    const err = new Error('Cannot reach the server.');
    err.hint = 'Run diskette serve in the project folder.';
    // The offline banner already says so, so views that show load errors can leave this one out.
    err.offline = true;
    throw err;
  }
  if (!res.ok) throw await fail(res);
  return res;
}

export const json = async (url) => (await request(url)).json();

// Sends body, when given, as JSON with method, and returns the answer's JSON, or null for an answer with no body. A
// request made with keepalive is completed by the browser even while the page goes away.
export async function send(method, url, body, keepalive = false) {
  const init = { method };
  if (keepalive) init.keepalive = true;
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await request(url, init);
  return res.status === 204 ? null : res.json();
}
