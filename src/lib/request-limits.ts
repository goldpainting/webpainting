/**
 * Longest text the public API routes accept, in characters. The forms use the
 * same numbers as `maxLength`, so a customer can't type past them.
 */
export const requestLimits = {
  name: 100,
  phone: 50,
  email: 254,
  date: 100,
  message: 5000,
  source: 100,
  // Also has to fit the assistant's own replies, which come back as history.
  chatMessage: 4000,
} as const;
