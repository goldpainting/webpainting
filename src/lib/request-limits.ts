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

/**
 * How many requests one visitor can send. Far above what a customer needs, even
 * for several people behind the same address.
 */
export const visitorLimits = {
  estimate: { max: 5, windowSeconds: 600 },
  chat: { max: 30, windowSeconds: 600 },
  // Appointments the chatbot emails, on top of the limit on messages.
  appointment: { max: 5, windowSeconds: 600 },
} as const;
