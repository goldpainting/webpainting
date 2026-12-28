import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requestLimits, visitorLimits } from '~/lib/request-limits';
import { sendEstimateEmail } from '~/server/email';
import { createRateLimit } from '~/server/rate-limit';

const allows = createRateLimit(visitorLimits.estimate);

const estimateRequestSchema = z.object({
  name: z.string().trim().min(2).max(requestLimits.name),
  phone: z.string().trim().min(7).max(requestLimits.phone),
  email: z.email().max(requestLimits.email),
  date: z.string().trim().max(requestLimits.date).optional().default(''),
  message: z.string().trim().min(5).max(requestLimits.message),
  source: z.string().trim().max(requestLimits.source).optional(),
});

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const parsed = estimateRequestSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    if (!allows(request)) {
      return NextResponse.json(
        { ok: false, error: 'TOO_MANY_REQUESTS' },
        {
          status: 429,
          headers: { 'Retry-After': `${visitorLimits.estimate.windowSeconds}` },
        }
      );
    }

    const result = await sendEstimateEmail(parsed.data);

    if (!result.success) {
      const status = result.error?.code === 'MISSING_SMTP_CONFIG' ? 503 : 500;

      return NextResponse.json(
        { ok: false, error: result.error?.code ?? 'EMAIL_ERROR' },
        { status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'REQUEST_ERROR' },
      { status: 400 }
    );
  }
}
