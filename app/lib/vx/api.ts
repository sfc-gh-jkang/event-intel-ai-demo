/** Reads a JSON endpoint and turns every failure into a sentence a customer can read. */
export async function getJson<T>(url: string, what: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, init);
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new Error(`Could not reach the server to load ${what}. Check the connection and reload.`);
  }
  let body: unknown = null;
  try {
    body = await r.json();
  } catch {
    throw new Error(`The server sent an unreadable reply while loading ${what}. Reload the page; if it keeps happening, the app may be restarting.`);
  }
  const msg = body && typeof body === 'object' && 'error' in body ? String((body as { error: unknown }).error) : null;
  if (!r.ok) throw new Error(msg ?? `Loading ${what} failed (status ${r.status}). Reload the page.`);
  if (!body || typeof body !== 'object' || Object.keys(body as object).length === 0) throw new Error(`The server returned no data for ${what}. Reload the page.`);
  return body as T;
}
