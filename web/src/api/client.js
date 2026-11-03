// The server's API. Every call throws an Error with the API's message and hint, and for a conflict the ticket file's
// current hash and content.

const fail = async (res) => {
  const body = await res.json().catch(() => ({}));
  const info = body.error || {};
  return Object.assign(new Error(info.message || `HTTP ${res.status}`), {
    hint: info.hint || '',
    code: info.code || '',
    status: res.status,
    hash: info.hash || '',
    content: info.content || '',
  });
};

export const request = async (url, init) => {
  let res;
  try {
    res = await fetch(url, init);
  } catch {
    throw Object.assign(new Error('Cannot reach the server.'), {
      hint: 'Run diskette serve in the project folder.',
      // The offline banner already says so, so views that show load errors can leave this one out.
      offline: true,
    });
  }
  if (!res.ok) throw await fail(res);
  return res;
};

export const json = async (url) => (await request(url)).json();

// Sends body, when given, as JSON with method, and returns the answer's JSON, or null for an answer with no body. A
// request made with keepalive is completed by the browser even while the page goes away.
export const send = async (method, url, body, keepalive = false) => {
  const init = { method };
  if (keepalive) init.keepalive = true;
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await request(url, init);
  return res.status === 204 ? null : res.json();
};
