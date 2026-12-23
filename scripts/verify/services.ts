// Local stand-ins for the two services the site talks to, so forms and chat can
// be tried end to end without a secret and without emailing anyone:
//   - SMTP: accepts any login and prints each message instead of delivering it.
//   - Gemini: books the visit when the last message says "book", else answers.
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'node:net';
import { text } from 'node:stream/consumers';

const smtpPort = Number(process.env.VERIFY_SMTP_PORT);
const geminiPort = Number(process.env.VERIFY_GEMINI_PORT);

function printEmail(message: string) {
  const [headers = '', ...rest] = message.split('\r\n\r\n');
  const body = rest.join('\r\n\r\n');
  const isBase64 = /content-transfer-encoding: base64/i.test(headers);
  const html = isBase64
    ? Buffer.from(body, 'base64').toString()
    : body.replaceAll('=\r\n', '').replaceAll('=3D', '=');
  const plain = html.replaceAll(/<[^>]+>/g, ' ').replaceAll(/\s+/g, ' ');
  const wanted = headers
    .split('\r\n')
    .filter((line) => /^(to|reply-to|subject):/i.test(line));
  console.log(`EMAIL ${wanted.join(' | ')}\n      ${plain.trim()}`);
}

const smtp = createServer((socket) => {
  const reply = (line: string) => socket.write(`${line}\r\n`);
  let buffer = '';
  let readingMessage = false;

  reply('220 verify');
  socket.on('error', () => socket.destroy());
  socket.on('data', (chunk: Buffer) => {
    buffer += chunk.toString();
    for (;;) {
      const end = readingMessage ? '\r\n.\r\n' : '\r\n';
      const at = buffer.indexOf(end);
      if (at === -1) return;
      const received = buffer.slice(0, at);
      buffer = buffer.slice(at + end.length);

      if (readingMessage) {
        readingMessage = false;
        printEmail(received);
        reply('250 kept');
        continue;
      }
      const command = received.slice(0, 4).toUpperCase();
      if (command === 'EHLO') {
        reply('250-verify');
        reply('250 AUTH PLAIN');
      } else if (command === 'AUTH') {
        reply('235 welcome');
      } else if (command === 'DATA') {
        readingMessage = true;
        reply('354 go on');
      } else if (command === 'QUIT') {
        reply('221 bye');
        socket.end();
      } else {
        reply('250 ok');
      }
    }
  });
});

type Part = {
  text?: string;
  functionResponse?: { response: { ok: boolean } };
};
type GeminiRequest = { contents?: { parts?: Part[] }[] };

const appointment = {
  fullName: 'Ana Test',
  phone: '941-555-0100',
  serviceAddress: '100 Example St, Sarasota',
  serviceNeeded: 'Interior painting',
  requestedDate: 'tomorrow',
  preferredTimeWindow: '8:00 AM - 10:00 AM',
};

const gemini = createHttpServer(async (request, response) => {
  const body = (await text(request)) || '{}';
  const { contents = [] } = JSON.parse(body) as GeminiRequest;
  const lastPart = contents.at(-1)?.parts?.[0] ?? {};
  let part: object = { text: 'Fake Gemini: thanks for writing!' };
  if (lastPart.functionResponse) {
    const { ok } = lastPart.functionResponse.response;
    part = {
      text: ok ? 'Fake Gemini: request sent.' : 'Fake Gemini: failed.',
    };
  } else if (/\bbook\b/i.test(lastPart.text ?? '')) {
    part = {
      functionCall: { name: 'createServiceAppointment', args: appointment },
    };
  }
  response.setHeader('content-type', 'application/json');
  response.end(
    JSON.stringify({
      candidates: [
        { content: { role: 'model', parts: [part] }, finishReason: 'STOP' },
      ],
    })
  );
});

// Down on purpose, to see what a customer is told when the email fails.
if (!process.env.VERIFY_SMTP_DOWN) smtp.listen(smtpPort, '127.0.0.1');
gemini.listen(geminiPort, '127.0.0.1');
console.log(`Fake SMTP on ${smtpPort}, fake Gemini on ${geminiPort}`);
