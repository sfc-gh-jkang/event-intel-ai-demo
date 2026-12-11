import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson } from '@/lib/vx/api';

const reply = (status: number, body: string) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status, headers: { 'Content-Type': 'application/json' } })));

describe('getJson', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('returns data on success', async () => { reply(200, '{"a":1}'); expect(await getJson('/x', 'things')).toEqual({ a: 1 }); });
  it('uses the server message on failure', async () => { reply(500, '{"error":"Could not read it."}'); await expect(getJson('/x', 'things')).rejects.toThrow('Could not read it.'); });
  it('never leaks a JSON parser message', async () => {
    reply(404, 'nope');
    await expect(getJson('/x', 'the forecast')).rejects.toThrow(/unreadable reply while loading the forecast/);
    await expect(getJson('/x', 'the forecast')).rejects.not.toThrow(/Unexpected token|JSON/);
  });
  it('treats an empty object as no data', async () => { reply(200, '{}'); await expect(getJson('/x', 'the forecast')).rejects.toThrow(/no data for the forecast/); });
  it('names the status when the body has no message', async () => { reply(503, '{"x":1}'); await expect(getJson('/x', 'things')).rejects.toThrow(/status 503/); });
  it('explains a network failure', async () => { vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))); await expect(getJson('/x', 'things')).rejects.toThrow(/Could not reach the server/); });
  it('passes an abort through untouched', async () => { vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Object.assign(new Error('a'), { name: 'AbortError' }))); await expect(getJson('/x', 'things')).rejects.toMatchObject({ name: 'AbortError' }); });
});
