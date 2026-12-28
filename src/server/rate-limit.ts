type RateLimitOptions = {
  /** Requests one visitor can make in each window. */
  max: number;
  windowSeconds: number;
};

/**
 * Counts requests per visitor and answers whether the next one may go on.
 *
 * The count lives in the memory of each server instance, so it stops a script
 * that hammers a form but isn't an exact global limit. The visitor's address is
 * `x-forwarded-for`, which Vercel overwrites, so a client can't fake it. Without
 * an address nobody is refused: losing a customer costs more than an extra email.
 */
export function createRateLimit({ max, windowSeconds }: RateLimitOptions) {
  const windowMs = windowSeconds * 1000;
  // Oldest window first, because a visitor is added again when theirs restarts.
  const visitors = new Map<string, { count: number; endsAt: number }>();

  return function allows(request: Request) {
    const address = request.headers.get('x-forwarded-for')?.split(',')[0];
    if (!address) return true;

    const now = Date.now();
    for (const [key, { endsAt }] of visitors) {
      if (endsAt > now) break;
      visitors.delete(key);
    }

    const visitor = visitors.get(address);
    if (!visitor) {
      visitors.set(address, { count: 1, endsAt: now + windowMs });
      return true;
    }
    visitor.count += 1;
    return visitor.count <= max;
  };
}
