// The server's API. Every call throws an Error with the API's message and hint, and for a conflict the ticket file's
// current hash and content.

/**
 * An Error the client throws, carrying what the API's error answer says.
 *
 * @typedef {Error & { hint: string, code?: string, status?: number, hash?: string, content?: string, offline?: boolean }} ApiError
 */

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

/**
 * Fetches a URL and returns the response, which is known to be ok.
 *
 * @param {string} url - The URL to fetch.
 * @param {globalThis.RequestInit} [init] - The fetch options.
 * @returns {Promise<Response>} The response.
 * @throws {ApiError} When the server cannot be reached, with `offline` set, or answers a status that is not ok.
 */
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

/**
 * Fetches a URL and returns the answer's JSON.
 *
 * @param {string} url - The URL to fetch.
 * @returns {Promise<object>} The parsed JSON answer.
 * @throws {ApiError} When the server cannot be reached or answers a status that is not ok.
 */
export const json = async (url) => (await request(url)).json();

/**
 * Sends body, when given, with method, and returns the answer's JSON, or null for an answer with no body. A file goes as
 * it is, under its own content type, and any other body goes as JSON. A request made with keepalive is completed by the
 * browser even while the page goes away.
 *
 * @param {string} method - The HTTP method.
 * @param {string} url - The URL to send to.
 * @param {object | globalThis.Blob} [body] - The file or the JSON body, left out to send none.
 * @param {boolean} [keepalive] - Whether the browser completes the request while the page goes away, false when omitted.
 * @returns {Promise<object | null>} The parsed JSON answer, or null for an answer with no body.
 * @throws {ApiError} When the server cannot be reached or answers a status that is not ok.
 */
export const send = async (method, url, body, keepalive = false) => {
  const init = { method };
  if (keepalive) init.keepalive = true;
  if (body instanceof Blob) init.body = body;
  else if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await request(url, init);
  return res.status === 204 ? null : res.json();
};
