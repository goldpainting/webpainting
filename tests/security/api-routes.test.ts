// Run with:
// node --import ./tests/acceptance/setup.ts --test "tests/security/**/*.test.ts"
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { beforeEach, describe, it, mock } from 'node:test';
import { loadApp } from '../acceptance/load.ts';
import { mailbox } from '../acceptance/mailbox.ts';

type Route = { POST: (request: Request) => Promise<Response> };

const estimate = loadApp('app/api/estimate/route.ts') as Route;
const chat = loadApp('app/api/chat/route.ts') as Route;

const nodemailer = createRequire(import.meta.url)('nodemailer') as {
  createTransport: (options: {
    tls?: { rejectUnauthorized?: boolean };
  }) => unknown;
};
const createTransport = mock.method(nodemailer, 'createTransport');
const logged = mock.method(console, 'error', (..._details: unknown[]) => {});

const serverDetail = 'Invalid login: 535 smtp.internal website@example.test';
const customer = {
  name: 'Ana Test',
  phone: '941-555-0100',
  email: 'ana@example.test',
  date: 'Next Monday',
  message: 'Two bedrooms and a hallway',
  source: 'Contact page form',
};

function post(route: Route, body: unknown) {
  return route.POST(
    new Request('http://site.test/api', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  );
}

function ask(...contents: string[]) {
  const messages = contents.map((content) => ({ role: 'user', content }));
  return post(chat, { messages });
}

/** Answers as Gemini would, one part per call, and keeps what it was asked. */
function geminiAnswers(...parts: object[]) {
  const requests: string[] = [];
  globalThis.fetch = async (input, init) => {
    requests.push(await new Request(input, init).text());
    return Response.json({
      candidates: [{ content: { role: 'model', parts: [parts.shift()] } }],
    });
  };
  return requests;
}

beforeEach(() => {
  mailbox.reset();
  createTransport.mock.resetCalls();
  logged.mock.resetCalls();
});

describe('photo proxy', () => {
  it('is gone, so nobody can make the server fetch a URL', () => {
    const route = path.resolve(
      import.meta.dirname,
      '../../src/app/api/photo-proxy/route.ts'
    );
    assert.equal(existsSync(route), false);
  });
});

describe('estimate request', () => {
  it('sends a message as long as the limit', async () => {
    const message = 'a'.repeat(5000);
    const response = await post(estimate, { ...customer, message });
    assert.equal(response.status, 200);
    assert.equal(mailbox.sent.length, 1);
  });

  const tooLong = {
    name: 'a'.repeat(101),
    phone: '1'.repeat(51),
    email: `ana@${'b.'.repeat(130)}test`,
    date: 'a'.repeat(101),
    message: 'a'.repeat(5001),
    source: 'a'.repeat(101),
  };
  for (const [field, value] of Object.entries(tooLong)) {
    it(`refuses a ${field} that is too long, and sends nothing`, async () => {
      const response = await post(estimate, { ...customer, [field]: value });
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), {
        ok: false,
        error: 'VALIDATION_ERROR',
      });
      assert.equal(mailbox.sent.length, 0);
    });
  }

  it('hides the email server error from the visitor and logs it', async () => {
    const failure = new Error(serverDetail);
    mailbox.failure = failure;
    const response = await post(estimate, customer);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      ok: false,
      error: 'EMAIL_SEND_FAILED',
    });
    assert.ok(logged.mock.calls[0]?.arguments.includes(failure));
  });

  it('checks the certificate of the server that gets the password', async () => {
    await post(estimate, customer);
    const [options] = createTransport.mock.calls[0]?.arguments ?? [];
    assert.ok(options);
    assert.notEqual(options.tls?.rejectUnauthorized, false);
  });
});

describe('chatbot', () => {
  it('answers a message as long as the limit', async () => {
    const requests = geminiAnswers({ text: 'Hello!' });
    const response = await ask('a'.repeat(4000));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { message: 'Hello!' });
    assert.equal(requests.length, 1);
  });

  it('refuses a message that is too long without asking Gemini', async () => {
    const requests = geminiAnswers({ text: 'Hello!' });
    const response = await ask('Hi', 'a'.repeat(4001));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'VALIDATION_ERROR' });
    assert.equal(requests.length, 0);
  });

  it('hides an internal error from the visitor and logs it', async () => {
    globalThis.fetch = () => Promise.reject(new Error(serverDetail));
    const response = await ask('Do you paint cabinets?');
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'CHAT_ERROR' });
    assert.equal(logged.mock.callCount(), 1);
  });

  it('keeps the email server error away from Gemini, which could repeat it', async () => {
    mailbox.failure = new Error(serverDetail);
    const args = {
      fullName: 'Ana Test',
      phone: '941-555-0100',
      serviceAddress: '100 Example St, Sarasota',
      serviceNeeded: 'Interior painting',
      requestedDate: 'Monday, January 4',
      preferredTimeWindow: '8:00 AM - 10:00 AM',
    };
    const requests = geminiAnswers(
      { functionCall: { name: 'createServiceAppointment', args } },
      { text: 'Please call us.' }
    );
    await ask('Book me for Monday morning');
    assert.match(requests[1] ?? '', /EMAIL_SEND_FAILED/);
    assert.doesNotMatch(requests[1] ?? '', /smtp\.internal/);
  });
});
