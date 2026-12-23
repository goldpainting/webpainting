import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { loadApp } from './load.ts';
import { mailbox } from './mailbox.ts';

const { POST } = loadApp('app/api/chat/route.ts') as {
  POST: (request: Request) => Promise<Response>;
};

const appointment = {
  fullName: 'Ana Test',
  phone: '941-555-0100',
  serviceAddress: '100 Example St, Sarasota',
  serviceNeeded: 'Interior painting',
  requestedDate: 'Monday, January 4',
  preferredTimeWindow: '8:00 AM - 10:00 AM',
};

type Part = { text: string } | { functionCall: { name: string; args: object } };

let requests: string[] = [];

/** Answers as Gemini would, one part per call, and keeps what it was asked. */
function geminiAnswers(...parts: Part[]) {
  requests = [];
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    requests.push(await request.text());
    const part = parts.shift();
    assert.ok(part, 'Gemini was called more times than expected');
    return Response.json({
      candidates: [
        { content: { role: 'model', parts: [part] }, finishReason: 'STOP' },
      ],
    });
  };
}

function bookingCall(args: object): Part {
  return { functionCall: { name: 'createServiceAppointment', args } };
}

function ask(...contents: string[]) {
  const messages = contents.map((content) => ({ role: 'user', content }));
  return POST(
    new Request('http://site.test/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    })
  );
}

describe('chatbot', () => {
  beforeEach(() => {
    mailbox.reset();
  });

  it('answers a question without emailing anyone', async () => {
    geminiAnswers({ text: 'We paint cabinets too!' });
    const response = await ask('Do you paint cabinets?');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      message: 'We paint cabinets too!',
    });
    assert.equal(mailbox.sent.length, 0);
  });

  it('emails the company a complete appointment request', async () => {
    geminiAnswers(bookingCall(appointment), { text: 'Request sent.' });
    const response = await ask('Book me for Monday morning');
    assert.deepEqual(await response.json(), { message: 'Request sent.' });

    const [email, ...others] = mailbox.sent;
    assert.ok(email);
    assert.equal(others.length, 0);
    assert.equal(email.to, 'goldlionpainting@gmail.com');
    for (const value of Object.values(appointment)) {
      assert.ok(email.html.includes(value), `missing "${value}"`);
    }
  });

  for (const [reason, wrong] of [
    ['without an address', { serviceAddress: '' }],
    ['outside the two windows', { preferredTimeWindow: '1:00 PM - 3:00 PM' }],
  ] as const) {
    it(`sends no appointment ${reason}`, async () => {
      geminiAnswers(bookingCall({ ...appointment, ...wrong }));
      const response = await ask('Book me');
      assert.equal(response.status, 500);
      assert.equal(mailbox.sent.length, 0);
    });
  }

  it('tells the model when the email failed, so it does not confirm the visit', async () => {
    mailbox.failure = new Error('Invalid login');
    geminiAnswers(bookingCall(appointment), { text: 'Please call us.' });
    await ask('Book me for Monday morning');
    assert.match(requests.at(-1) ?? '', /"ok":false/);
  });

  it('tells the model never to give a price', async () => {
    geminiAnswers({ text: 'Free estimate!' });
    await ask('How much for a bedroom?');
    assert.match(requests[0] ?? '', /NEVER give exact numbers/);
  });
});
