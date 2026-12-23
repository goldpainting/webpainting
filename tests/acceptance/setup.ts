// Loaded before every test file. Made-up values replace whatever the shell has,
// and nothing can leave this machine: email goes to a closed local port and
// `fetch` fails until a test provides its own answer.
import './hooks.ts';

Object.assign(process.env, {
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: '9',
  SMTP_USER: 'website@example.test',
  PASS: 'not-a-real-password',
  GEMINI_API_KEY: 'not-a-real-gemini-key',
  GOOGLE_PLACES_API_KEY: 'not-a-real-places-key',
});
delete process.env.SKIP_ENV_VALIDATION;

globalThis.fetch = (input) => {
  const url = input instanceof Request ? input.url : String(input);
  return Promise.reject(new Error(`Blocked a real request to ${url}`));
};
