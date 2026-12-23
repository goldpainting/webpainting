import assert from 'node:assert/strict';
import { it } from 'node:test';
import { loadApp } from './load.ts';
import { mailbox } from './mailbox.ts';

// A file of its own because the app reads its settings once, when it loads.
delete process.env.SMTP_USER;
delete process.env.PASS;

const { POST } = loadApp('app/api/estimate/route.ts') as {
  POST: (request: Request) => Promise<Response>;
};

it('answers 503 instead of losing the request in silence when email is not set up', async () => {
  const response = await POST(
    new Request('http://site.test/api/estimate', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Ana Test',
        phone: '941-555-0100',
        email: 'ana@example.test',
        message: 'Two bedrooms',
      }),
    })
  );
  assert.equal(response.status, 503);
  assert.equal(mailbox.sent.length, 0);
});
