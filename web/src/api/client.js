// The server's API. Every call throws an Error carrying the API's message and hint.

async function fail(res) {
  const body = await res.json().catch(() => ({}));
  const info = body.error || {};
  const err = new Error(info.message || `HTTP ${res.status}`);
  err.hint = info.hint || '';
  err.code = info.code || '';
  err.status = res.status;
  return err;
}

export async function request(url) {
  let res;
  try {
    res = await fetch(url);
  } catch {
    const err = new Error('Cannot reach the server.');
    err.hint = 'Run diskette serve in the project folder.';
    throw err;
  }
  if (!res.ok) throw await fail(res);
  return res;
}

export const json = async (url) => (await request(url)).json();
