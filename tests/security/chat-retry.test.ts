// Run with:
// node --import ./tests/acceptance/setup.ts --test "tests/security/**/*.test.ts"
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { loadApp } from '../acceptance/load.ts';
import { mailbox } from '../acceptance/mailbox.ts';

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

const booking = {
  functionCall: {
    name: 'createServiceAppointment',
    args: {
      fullName: 'Ana Test',
      phone: '941-555-0100',
      serviceAddress: '100 Example St, Sarasota',
      serviceNeeded: 'Interior painting',
      requestedDate: 'Monday, January 4',
      preferredTimeWindow: '8:00 AM - 10:00 AM',
    },
  },
};

function answer(part: object) {
  return Response.json({
    candidates: [{ content: { role: 'model', parts: [part] } }],
  });
}

function quotaError() {
  return Response.json(
    { error: { code: 429, message: 'Quota' } },
    { status: 429 }
  );
}

/** Answers by model name. Returns the models asked, in order. */
function geminiPerModel(reply: (model: string) => Response) {
  const models: string[] = [];
  globalThis.fetch = async (input, init) => {
    const { url } = new Request(input, init);
    const model = /models\/([^:]+):/.exec(url)?.[1] ?? '';
    models.push(model);
    return reply(model);
  };
  return models;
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
  beforeEach(() => {
    mailbox.reset();
  });

  it('asks again when Gemini is overloaded for a moment', async () => {
    const calls = geminiFails(503);
    const response = await ask();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { message: 'Hi' });
    assert.equal(calls.count, 2);
  });

  it('asks another model at once when one reaches its quota', async () => {
    const models = geminiPerModel((model) =>
      model === 'gemini-2.5-flash-lite' ? quotaError() : answer({ text: 'Hi' })
    );
    const response = await ask();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { message: 'Hi' });
    assert.deepEqual(models, [
      'gemini-2.5-flash-lite',
      'gemini-3.5-flash-lite',
    ]);
  });

  it('says the quota ran out only after trying every model', async () => {
    const models = geminiPerModel(quotaError);
    const response = await ask();
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'CHAT_QUOTA' });
    assert.equal(models.length, 3);
    assert.equal(new Set(models).size, 3);
  });

  it('confirms an appointment already emailed when Gemini fails after it', async () => {
    let calls = 0;
    geminiPerModel(() => {
      calls += 1;
      return calls === 1 ? answer(booking) : quotaError();
    });
    const response = await ask();
    assert.equal(response.status, 200);
    assert.match(JSON.stringify(await response.json()), /request was sent/);
    assert.equal(mailbox.sent.length, 1);
  });

  it('asks to call when the appointment email and Gemini both fail', async () => {
    mailbox.failure = new Error('Invalid login');
    let calls = 0;
    geminiPerModel(() => {
      calls += 1;
      return calls === 1 ? answer(booking) : quotaError();
    });
    const response = await ask();
    assert.equal(response.status, 200);
    const text = JSON.stringify(await response.json());
    assert.match(text, /call \(941\) 462-5894/);
    assert.doesNotMatch(text, /was sent/);
  });

  it('does not repeat a request Gemini rejects as wrong', async () => {
    const calls = geminiFails(400);
    const response = await ask();
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'CHAT_ERROR' });
    assert.equal(calls.count, 1);
  });
});
