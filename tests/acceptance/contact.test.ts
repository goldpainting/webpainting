import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { attributeValues, pages } from './site.ts';

// Written out on purpose instead of read from siteConfig: a typo there would
// send every customer to a stranger, and this is what notices.
const phoneDigits = '9414625894';
const email = 'goldlionpainting@gmail.com';

type StructuredData = { telephone?: string; email?: string };

function structuredData(html: string) {
  const scripts = html.matchAll(
    /<script[^>]*application\/ld\+json[^>]*>(.*?)<\/script>/gs
  );
  return [...scripts].map(
    (match) => JSON.parse(match[1] ?? '') as StructuredData
  );
}

describe('contact details', () => {
  for (const { route, html } of pages) {
    it(`${route} sends customers to the company phone, email and WhatsApp`, () => {
      const links = attributeValues(html, 'a', 'href');
      const phones = links.filter((href) => href.startsWith('tel:'));
      const emails = links.filter((href) => href.startsWith('mailto:'));
      const chats = links.filter((href) => href.includes('wa.me/'));

      assert.ok(phones.length > 0, 'no phone link');
      assert.ok(emails.length > 0, 'no email link');
      assert.ok(chats.length > 0, 'no WhatsApp link');
      for (const href of phones) {
        assert.equal(href.replace(/\D/g, '').replace(/^1/, ''), phoneDigits);
      }
      for (const href of emails) {
        assert.equal(href.toLowerCase(), `mailto:${email}`);
      }
      for (const href of chats) {
        assert.equal(href, `https://wa.me/1${phoneDigits}`);
      }
    });

    it(`${route} gives search engines the same phone and email`, () => {
      const business = structuredData(html).find((data) => data.telephone);
      assert.equal(business?.telephone?.replace(/\D/g, ''), `1${phoneDigits}`);
      assert.equal(business.email?.toLowerCase(), email);
    });
  }
});
