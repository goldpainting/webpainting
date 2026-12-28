// Run with:
// node --import ./tests/acceptance/setup.ts --test "tests/security/**/*.test.ts"
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { loadApp } from '../acceptance/load.ts';
import { mailbox } from '../acceptance/mailbox.ts';

type Route = { POST: (request: Request) => Promise<Response> };

const estimate = loadApp('app/api/estimate/route.ts') as Route;
const chat = loadApp('app/api/chat/route.ts') as Route;

const tenMinutes = 10 * 60 * 1000;
const customer = {
  name: 'Ana Test',
  phone: '941-555-0100',
  email: 'ana@example.test',
  message: 'Two bedrooms and a hallway',
};
const question = { messages: [{ role: 'user', content: 'Hi' }] };

function post(route: Route, body: unknown, ip?: string) {
  return route.POST(
    new Request('http://site.test/api', {
      method: 'POST',
      headers: ip ? { 'x-forwarded-for': ip } : {},
      body: JSON.stringify(body),
    })
  );
}

/** One visitor who keeps sending the same thing. */
function visitor(route: Route, body: unknown, ip: string) {
  return () => post(route, body, ip);
}

/** Sends one after the other, as a visitor would. */
async function statuses(
  times: number,
  send: () => Promise<Response>
): Promise<number[]> {
  if (times === 0) return [];
  const { status } = await send();
  return [status, ...(await statuses(times - 1, send))];
}

beforeEach(() => {
  mailbox.reset();
  mock.timers.enable({ apis: ['Date'], now: Date.now() });
});

afterEach(() => {
  mock.timers.reset();
});

describe('estimate request limit', () => {
  it('sends five from one visitor and refuses the sixth', async () => {
    const send = visitor(estimate, customer, '203.0.113.1');
    assert.deepEqual(await statuses(5, send), [200, 200, 200, 200, 200]);
    const refused = await send();
    assert.equal(refused.status, 429);
    assert.equal(refused.headers.get('retry-after'), '600');
    assert.deepEqual(await refused.json(), {
      ok: false,
      error: 'TOO_MANY_REQUESTS',
    });
    assert.equal(mailbox.sent.length, 5);
  });

  it('lets the same visitor write again after ten minutes', async () => {
    const send = visitor(estimate, customer, '203.0.113.2');
    await statuses(6, send);
    mock.timers.tick(tenMinutes);
    const response = await send();
    assert.equal(response.status, 200);
  });

  it('does not make one visitor pay for another', async () => {
    await statuses(6, () => post(estimate, customer, '203.0.113.3'));
    const response = await post(estimate, customer, '203.0.113.4');
    assert.equal(response.status, 200);
  });

  it('does not count a form with a mistake', async () => {
    const ip = '203.0.113.5';
    await statuses(6, () => post(estimate, { ...customer, phone: '' }, ip));
    const response = await post(estimate, customer, ip);
    assert.equal(response.status, 200);
  });

  it('never loses a request because the address is unknown', async () => {
    const answers = await statuses(8, () => post(estimate, customer));
    assert.ok(answers.every((status) => status === 200));
  });
});

describe('chatbot limit', () => {
  it('answers thirty messages from one visitor and stops asking Gemini', async () => {
    let asked = 0;
    globalThis.fetch = async () => {
      asked += 1;
      return Response.json({
        candidates: [{ content: { role: 'model', parts: [{ text: 'Hi' }] } }],
      });
    };
    const send = visitor(chat, question, '203.0.113.6');
    const answers = await statuses(30, send);
    assert.ok(answers.every((status) => status === 200));
    const refused = await send();
    assert.equal(refused.status, 429);
    assert.deepEqual(await refused.json(), { error: 'TOO_MANY_REQUESTS' });
    assert.equal(asked, 30);
  });

  it('emails five appointments from one visitor and tells Gemini the sixth failed', async () => {
    const args = {
      fullName: 'Ana Test',
      phone: '941-555-0100',
      serviceAddress: '100 Example St, Sarasota',
      serviceNeeded: 'Interior painting',
      requestedDate: 'Monday, January 4',
      preferredTimeWindow: '8:00 AM - 10:00 AM',
    };
    const booking = {
      functionCall: { name: 'createServiceAppointment', args },
    };
    const asked: string[] = [];
    globalThis.fetch = async (input, init) => {
      const body = await new Request(input, init).text();
      asked.push(body);
      const part = body.includes('functionResponse') ? { text: 'Ok' } : booking;
      return Response.json({
        candidates: [{ content: { role: 'model', parts: [part] } }],
      });
    };
    await statuses(5, visitor(chat, question, '203.0.113.7'));
    assert.equal(mailbox.sent.length, 5);
    assert.doesNotMatch(asked.at(-1) ?? '', /TOO_MANY_REQUESTS/);

    const sixth = await post(chat, question, '203.0.113.7');
    assert.equal(sixth.status, 200);
    assert.equal(mailbox.sent.length, 5);
    assert.match(asked.at(-1) ?? '', /TOO_MANY_REQUESTS/);
  });
});
