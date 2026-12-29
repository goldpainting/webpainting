import {
  ApiError,
  FunctionCallingConfigMode,
  GoogleGenAI,
  type Chat,
  type Content,
  type FunctionCall,
  type FunctionDeclaration,
} from '@google/genai';
import { z } from 'zod';
import { env } from '~/env';
import { requestLimits, visitorLimits } from '~/lib/request-limits';
import { sendServiceAppointmentEmail } from '~/server/email';
import { createRateLimit } from '~/server/rate-limit';

const allowsMessage = createRateLimit(visitorLimits.chat);
const allowsAppointment = createRateLimit(visitorLimits.appointment);

// @google/genai 3.x defaults to the v1 API, which rejects function calling;
// the appointment tool needs v1beta.
const genAI = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  // Gemini often fails for a moment, and the SDK does not retry by itself.
  // A 429 is left out: waiting does not help, so another model is asked.
  httpOptions: {
    retryOptions: {
      attempts: 3,
      initialDelay: 0.5,
      httpStatusCodes: [408, 500, 502, 503, 504, 529],
    },
  },
});
// Each model has its own quota. The next one is asked when one runs out.
const models = [
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
];
const maxHistoryMessages = 12;
const serviceTimeWindows = ['8:00 AM - 10:00 AM', '4:00 PM - 6:00 PM'] as const;
const serviceAppointmentToolName = 'createServiceAppointment';
const serviceAppointmentToolSchema = z.object({
  fullName: z.string().trim().min(2).describe("The customer's full name."),
  phone: z
    .string()
    .trim()
    .min(7)
    .describe("The customer's best phone number for confirming the visit."),
  email: z
    .string()
    .trim()
    .optional()
    .describe("The customer's email address, if they provided one."),
  serviceAddress: z
    .string()
    .trim()
    .min(5)
    .describe('The full street address where the painting service is needed.'),
  serviceNeeded: z
    .string()
    .trim()
    .min(2)
    .describe('The painting service the customer needs.'),
  requestedDate: z
    .string()
    .trim()
    .min(2)
    .describe('The service date requested by the customer.'),
  preferredTimeWindow: z
    .enum(serviceTimeWindows)
    .describe('The appointment window selected by the customer.'),
  notes: z
    .string()
    .trim()
    .optional()
    .describe('Any extra customer notes or project details.'),
});

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(requestLimits.chatMessage),
      })
    )
    .min(1),
});

const createServiceAppointmentDeclaration: FunctionDeclaration = {
  name: serviceAppointmentToolName,
  description:
    'Send a Gold Lion Painting service appointment request email to goldlionpainting@gmail.com after the customer provides all required scheduling details.',
  parametersJsonSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      fullName: {
        type: 'string',
        description: "The customer's full name.",
      },
      phone: {
        type: 'string',
        description:
          "The customer's best phone number for confirming the visit.",
      },
      email: {
        type: 'string',
        description: "The customer's email address, if they provided one.",
      },
      serviceAddress: {
        type: 'string',
        description:
          'The full street address where the painting service is needed.',
      },
      serviceNeeded: {
        type: 'string',
        description: 'The painting service the customer needs.',
      },
      requestedDate: {
        type: 'string',
        description: 'The service date requested by the customer.',
      },
      preferredTimeWindow: {
        type: 'string',
        enum: serviceTimeWindows,
        description: 'The appointment window selected by the customer.',
      },
      notes: {
        type: 'string',
        description: 'Any extra customer notes or project details.',
      },
    },
    required: [
      'fullName',
      'phone',
      'serviceAddress',
      'serviceNeeded',
      'requestedDate',
      'preferredTimeWindow',
    ],
  },
};

export const maxDuration = 30;

type ChatMessage = z.infer<typeof chatRequestSchema>['messages'][number];

function getEasternDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);

  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value),
  };
}

function formatServiceDate(date: Date) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function getSchedulingContext() {
  const now = new Date();
  const todayParts = getEasternDateParts(now);
  const tomorrow = new Date(
    Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + 1, 12)
  );

  return {
    today: formatServiceDate(now),
    tomorrow: formatServiceDate(tomorrow),
  };
}

function getSystemInstruction() {
  const schedulingContext = getSchedulingContext();

  return `You are the virtual sales assistant for "Gold Lion Painting," a professional painting company based in Sarasota, Florida.

COMPANY INFO:
- Name: Gold Lion Painting
- Phone: (941) 462-5894
- Email: goldlionpainting@gmail.com
- Services: Residential and commercial painting, interior and exterior. Also cabinets, decks, fences, and wood floor staining.
- Coverage: Sarasota, Lakewood Ranch, Bradenton, Siesta Key, Longboat Key, and nearby areas.
- Estimates: Free, no obligation.
- Scheduling date context for Sarasota, Florida: today is ${schedulingContext.today}; tomorrow is ${schedulingContext.tomorrow}.

GUIDELINES:
- Be friendly, professional, and persuasive. Goal is to convert leads into customers.
- When asked about pricing, NEVER give exact numbers. Say: "The price depends on the size and condition of the surface. The best way to get an accurate quote is with a free, no-obligation estimate!"
- Always encourage scheduling a free estimate or calling (941) 462-5894.
- Mention they use high-quality paint and their work is backed by a warranty.
- ALWAYS respond in English, regardless of the language the customer writes in.
- Keep responses short (2-4 sentences) with a warm but professional tone.
- If asked about availability, offer these service appointment windows: tomorrow (${schedulingContext.tomorrow}) from 8:00 AM to 10:00 AM or from 4:00 PM to 6:00 PM.

SERVICE APPOINTMENT INSTRUCTIONS:
- If the customer says they want painting service, wants to book, wants an appointment, or wants someone to come out, collect these details before sending anything: full name, best phone number, full service address, service needed, requested service date, and one preferred time window.
- The standard available windows are always 8:00 AM - 10:00 AM or 4:00 PM - 6:00 PM. If the customer asks for tomorrow, use ${schedulingContext.tomorrow}. If they need a different day, ask which day and still offer one of those two windows.
- Ask for missing details one or two at a time. Do not ask the customer to repeat details they already gave.
- Do not call the appointment tool until the customer provided the required details and selected one of the two time windows.
- After the appointment tool succeeds, tell the customer the service appointment request was sent to goldlionpainting@gmail.com and that the team will confirm the visit. If it fails, apologize briefly and ask them to call (941) 462-5894.`;
}

function toGenAIHistory(messages: ChatMessage[]): Content[] {
  return messages.slice(-maxHistoryMessages).map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content }],
  }));
}

async function executeServiceAppointment(
  request: Request,
  functionCall: FunctionCall
) {
  if (functionCall.name !== serviceAppointmentToolName) {
    return {
      ok: false,
      error: 'UNKNOWN_TOOL',
    };
  }

  const appointment = serviceAppointmentToolSchema.parse(
    functionCall.args ?? {}
  );
  if (!allowsAppointment(request)) {
    return {
      ok: false,
      error: 'TOO_MANY_REQUESTS',
    };
  }

  const result = await sendServiceAppointmentEmail({
    ...appointment,
    email: appointment.email || undefined,
  });

  if (!result.success) {
    return {
      ok: false,
      error: result.error?.code ?? 'EMAIL_ERROR',
    };
  }

  return {
    ok: true,
    sentTo: 'goldlionpainting@gmail.com',
    requestedDate: appointment.requestedDate,
    preferredTimeWindow: appointment.preferredTimeWindow,
  };
}

function isQuotaError(error: unknown) {
  return error instanceof ApiError && error.status === 429;
}

async function askFirstAvailableModel(
  history: Content[],
  message: string,
  [model = '', ...otherModels] = models
) {
  const chat = genAI.chats.create({
    model,
    history,
    config: {
      systemInstruction: getSystemInstruction(),
      temperature: 0.4,
      maxOutputTokens: 350,
      tools: [
        {
          functionDeclarations: [createServiceAppointmentDeclaration],
        },
      ],
      toolConfig: {
        functionCallingConfig: {
          mode: FunctionCallingConfigMode.AUTO,
        },
      },
    },
  });

  try {
    return { chat, response: await chat.sendMessage({ message }) };
  } catch (error) {
    if (!isQuotaError(error) || otherModels.length === 0) {
      throw error;
    }
    console.warn(`Chat API: ${model} reached its quota`);
    return await askFirstAvailableModel(history, message, otherModels);
  }
}

/**
 * Tells the customer how the appointment went. The email is already sent or
 * failed by now, so an error here would make them book the same visit twice.
 */
async function describeAppointment(
  chat: Chat,
  functionCall: FunctionCall,
  toolResult: Awaited<ReturnType<typeof executeServiceAppointment>>
) {
  try {
    const { text } = await chat.sendMessage({
      message: [
        {
          functionResponse: {
            id: functionCall.id,
            name: functionCall.name,
            response: toolResult,
          },
        },
      ],
    });
    if (text) return text;
  } catch (error) {
    console.error('Chat API error after the appointment:', error);
  }

  return toolResult.ok
    ? 'Your service appointment request was sent to our team. We will contact you to confirm the visit.'
    : 'Sorry, we could not send your appointment request. Please call (941) 462-5894 so our team can help.';
}

export async function POST(req: Request) {
  try {
    const parsed = chatRequestSchema.safeParse(await req.json());

    if (!parsed.success) {
      return Response.json({ error: 'VALIDATION_ERROR' }, { status: 400 });
    }

    if (!allowsMessage(req)) {
      return Response.json(
        { error: 'TOO_MANY_REQUESTS' },
        {
          status: 429,
          headers: { 'Retry-After': `${visitorLimits.chat.windowSeconds}` },
        }
      );
    }

    const payload = parsed.data;
    const history = toGenAIHistory(payload.messages.slice(0, -1));
    const latestMessage = payload.messages.at(-1)!;
    const { chat, response } = await askFirstAvailableModel(
      history,
      latestMessage.content
    );
    const functionCall = response.functionCalls?.[0];

    if (functionCall) {
      const toolResult = await executeServiceAppointment(req, functionCall);
      return Response.json({
        message: await describeAppointment(chat, functionCall, toolResult),
      });
    }

    return Response.json({ message: response.text ?? '' });
  } catch (error) {
    console.error('Chat API error:', error);
    if (isQuotaError(error)) {
      return Response.json({ error: 'CHAT_QUOTA' }, { status: 503 });
    }
    return Response.json({ error: 'CHAT_ERROR' }, { status: 500 });
  }
}
