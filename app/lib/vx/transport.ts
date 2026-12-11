import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { snowflake } from '@/lib/snowflake';
import { ACCOUNT, HOST } from './config';

/**
 * How the app talks to the account's REST APIs (MCP servers, Cortex chat).
 *
 * Deployed: the platform's egress proxy only lets an app reach the account through the SAR SDK, as the app's own
 * service identity (EVENTINTEL_APP_ROLE). No credentials are held by the app.
 * Local: no platform token exists, so a stand-in service user with the same role signs a key-pair JWT.
 */
export const deployed = () => existsSync('/snowflake/session/token');

export type Reply = { ok: boolean; status: number; text: () => Promise<string> };
type Init = { method?: string; headers?: Record<string, string>; body?: string; timeoutMs?: number; signal?: AbortSignal };

const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');

function localJwt(): string {
  const key = createPrivateKey(readFileSync((process.env.VX_KEY ?? "").replace(/^~/, homedir()), 'utf8'));
  const der = createPublicKey(key).export({ type: 'spki', format: 'der' });
  const fp = 'SHA256:' + createHash('sha256').update(der).digest('base64');
  const now = Math.floor(Date.now() / 1000);
  const q = `${ACCOUNT}.EVENTINTEL_APP_DEV_USER`;
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: `${q}.${fp}`, sub: q, iat: now, exp: now + 3000 }));
  return `${head}.${body}.${b64u(sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key))}`;
}

export async function acct(path: string, init: Init = {}): Promise<Reply> {
  const timeoutMs = init.timeoutMs ?? 120_000;
  if (deployed()) {
    const r = await snowflake.fetch(path, { method: init.method ?? 'GET', headers: init.headers, body: init.body, timeoutMs, signal: init.signal });
    return { ok: r.ok, status: r.status, text: () => r.text() };
  }
  const r = await fetch(`https://${HOST}${path}`, {
    method: init.method ?? 'GET',
    headers: { ...init.headers, Authorization: `Bearer ${localJwt()}`, 'X-Snowflake-Authorization-Token-Type': 'KEYPAIR_JWT' },
    body: init.body,
    signal: init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs),
  });
  return { ok: r.ok, status: r.status, text: () => r.text() };
}
