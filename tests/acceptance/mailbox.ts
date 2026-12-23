// Stands in for the SMTP server: keeps each message instead of sending it.
import { createRequire } from 'node:module';

type SentEmail = {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
};

export const mailbox = {
  sent: [] as SentEmail[],
  /** Set it to make the next deliveries fail, as when Gmail refuses the login. */
  failure: undefined as Error | undefined,
  reset() {
    this.sent = [];
    this.failure = undefined;
  },
};

const transporter = {
  sendMail: (email: SentEmail) => {
    if (mailbox.failure) return Promise.reject(mailbox.failure);
    mailbox.sent.push(email);
    return Promise.resolve({});
  },
};

// `require`, like the compiled app: `import` would patch a second copy of it.
const nodemailer = createRequire(import.meta.url)('nodemailer') as object;
Object.assign(nodemailer, { createTransport: () => transporter });
