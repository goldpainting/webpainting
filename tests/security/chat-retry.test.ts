// Run with:
// node --import ./tests/acceptance/setup.ts --test "tests/security/**/*.test.ts"
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadApp } from '../acceptance/load.ts';

const { POST } = loadApp('app/api/chat/route.ts') as {
  POST: (request: Request) => Promise<Response>;
};

/** Gemini fails with these statuses, then answers. Returns the call count. */
function geminiFails(...failures: number[]) {
  const calls = { count: 0 };
  globalThis.fetch = async () => {
    calls.count += 1;
    const status = failures.shift();
    return status
      ? Response.json({ error: { code: status, message: 'No' } }, { status })
      : Response.json({
          candidates: [{ content: { role: 'model', parts: [{ text: 'Hi' }] } }],
        });
  };
  return calls;
}

function ask() {
  const messages = [{ role: 'user', content: 'Hi' }];
  return POST(
    new Request('http://site.test/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    })
  );
}

describe('chatbot when Gemini fails', () => {
  it('asks again when Gemini is overloaded for a moment', async () => {
    const calls = geminiFails(503);
    const response = await ask();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { message: 'Hi' });
    assert.equal(calls.count, 2);
  });

  it('gives up after three tries and says the quota ran out', async () => {
    const calls = geminiFails(429, 429, 429, 429);
    const response = await ask();
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'CHAT_QUOTA' });
    assert.equal(calls.count, 3);
  });

  it('does not repeat a request Gemini rejects as wrong', async () => {
    const calls = geminiFails(400);
    const response = await ask();
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'CHAT_ERROR' });
    assert.equal(calls.count, 1);
  });
});
