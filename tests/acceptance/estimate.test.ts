import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { loadApp } from './load.ts';
import { mailbox } from './mailbox.ts';

const { POST } = loadApp('app/api/estimate/route.ts') as {
  POST: (request: Request) => Promise<Response>;
};

const customer = {
  name: 'Ana Test',
  phone: '941-555-0100',
  email: 'ana@example.test',
  date: 'Next Monday',
  message: 'Two bedrooms and a hallway',
  source: 'Contact page form',
};

function send(body: unknown) {
  return POST(
    new Request('http://site.test/api/estimate', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  );
}

describe('estimate request', () => {
  beforeEach(() => {
    mailbox.reset();
  });

  it('emails the company everything the customer wrote', async () => {
    const response = await send(customer);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });

    const [email, ...others] = mailbox.sent;
    assert.ok(email);
    assert.equal(others.length, 0);
    assert.equal(email.to, 'goldlionpainting@gmail.com');
    assert.equal(email.replyTo, customer.email);
    for (const value of Object.values(customer)) {
      assert.ok(email.html.includes(value), `missing "${value}"`);
    }
  });

  it('still reaches the company when the optional fields are left out', async () => {
    const { date: _date, source: _source, ...required } = customer;
    const response = await send(required);
    assert.equal(response.status, 200);
    assert.equal(mailbox.sent.length, 1);
  });

  for (const field of ['name', 'phone', 'email', 'message'] as const) {
    it(`refuses a request without ${field}, and sends nothing`, async () => {
      const response = await send({ ...customer, [field]: ' ' });
      assert.equal(response.status, 400);
      assert.equal(mailbox.sent.length, 0);
    });
  }

  it('refuses a body that is not JSON', async () => {
    const response = await send('not json');
    assert.equal(response.status, 400);
    assert.equal(mailbox.sent.length, 0);
  });

  it('shows markup from a customer as text', async () => {
    const markup = '<img src=x onerror=alert(1)>';
    await send({ ...customer, name: markup, message: markup, source: markup });
    const [email] = mailbox.sent;
    assert.ok(email);
    assert.ok(!email.html.includes('<img'));
    assert.ok(email.html.includes('&lt;img'));
  });

  it('never tells the customer it was sent when the email failed', async () => {
    mailbox.failure = new Error('Invalid login');
    const response = await send(customer);
    assert.equal(response.status, 500);
    const body = (await response.json()) as { ok: boolean };
    assert.equal(body.ok, false);
  });
});
