import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'http';
import { createApp } from '../server';

describe('failed-auth rate limiter', () => {
  let server: Server | undefined;
  let baseUrl = '';
  const prevToken = process.env.CLINPHARM_API_TOKEN;
  const prevMax = process.env.CLINPHARM_FAILED_AUTH_RATE_LIMIT_MAX;

  beforeAll(async () => {
    process.env.CLINPHARM_API_TOKEN = 'test-token-batch2';
    process.env.CLINPHARM_FAILED_AUTH_RATE_LIMIT_MAX = '3';
    const app = await createApp({ serveDistOnly: true });
    server = app.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => server!.once('listening', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
  });

  afterAll(async () => {
    await new Promise<void>(resolve => server?.close(() => resolve()));
    if (prevToken === undefined) delete process.env.CLINPHARM_API_TOKEN;
    else process.env.CLINPHARM_API_TOKEN = prevToken;
    if (prevMax === undefined) delete process.env.CLINPHARM_FAILED_AUTH_RATE_LIMIT_MAX;
    else process.env.CLINPHARM_FAILED_AUTH_RATE_LIMIT_MAX = prevMax;
  });

  it('throttles repeated failed auth with 429, success clears bucket', async () => {
    const bad = () => fetch(`${baseUrl}/api/copilot/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer wrong' }, body: '{}' });
    expect((await bad()).status).toBe(401);
    expect((await bad()).status).toBe(401);
    // success before limit clears the bucket
    const ok = await fetch(`${baseUrl}/api/copilot/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token-batch2' }, body: JSON.stringify({ query: 'x' }) });
    expect(ok.status).toBe(503); // AI_UNAVAILABLE, auth passed
    expect((await bad()).status).toBe(401);
    expect((await bad()).status).toBe(401);
    expect((await bad()).status).toBe(401);
    const limited = await bad();
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
  });
});
