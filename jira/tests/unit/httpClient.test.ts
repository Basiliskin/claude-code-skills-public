import { describe, expect, it } from 'vitest';
import { JiraHttpClient } from '../../src/tracking/infrastructure/httpClient.js';

const creds = { site: 'https://x.atlassian.net', email: 'a@b.co', token: 'TOPSECRET' };
const res = (status: number, body: unknown, headers: Record<string, string> = {}): Response =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

describe('JiraHttpClient', () => {
  it('retries idempotent requests on 429 honoring Retry-After, never writes', async () => {
    const seen: number[] = [];
    let n = 0;
    const fetchImpl = (() => Promise.resolve(n++ === 0 ? res(429, {}, { 'retry-after': '2' }) : res(200, { ok: true }))) as unknown as typeof fetch;
    const c = new JiraHttpClient(creds, { fetchImpl, sleep: (ms) => (seen.push(ms), Promise.resolve()) });
    expect(await c.json({ method: 'GET', path: '/x', idempotent: true })).toEqual({ ok: true });
    expect(seen).toEqual([2000]);

    n = 0;
    await expect(c.json({ method: 'POST', path: '/x' })).rejects.toMatchObject({ code: 'REJECTED' });
    expect(n).toBe(1);
  });

  it('maps statuses to error codes and redacts the token', async () => {
    const mk = (status: number) => new JiraHttpClient(creds, { fetchImpl: (() => Promise.resolve(res(status, { errorMessages: ['leak TOPSECRET'] }))) as unknown as typeof fetch });
    await expect(mk(401).json({ method: 'GET', path: '/x' })).rejects.toMatchObject({ code: 'AUTH' });
    await expect(mk(404).json({ method: 'GET', path: '/x' })).rejects.toMatchObject({ code: 'NOT_FOUND', message: expect.not.stringContaining('TOPSECRET') });
    await expect(mk(400).json({ method: 'GET', path: '/x' })).rejects.toMatchObject({ code: 'REJECTED', message: expect.stringContaining('<redacted>') });
  });

  it('sends basic auth and JSON bodies', async () => {
    let captured: RequestInit | undefined;
    const fetchImpl = ((_: string, init: RequestInit) => ((captured = init), Promise.resolve(res(204, null)))) as unknown as typeof fetch;
    await new JiraHttpClient(creds, { fetchImpl }).send({ method: 'PUT', path: '/rest/api/3/issue/T-1', body: { a: 1 } });
    const h = captured?.headers as Record<string, string>;
    expect(h['Authorization']).toBe('Basic ' + Buffer.from('a@b.co:TOPSECRET').toString('base64'));
    expect(captured?.body).toBe('{"a":1}');
  });
});
