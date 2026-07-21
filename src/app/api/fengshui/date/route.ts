import { calcDate, type EventType } from '@/lib/fengshui/date';
import {
  createFengshuiStreamResponse,
  fengshuiMessage,
  normalizeFengshuiLanguage,
  questionFrom,
} from '@/lib/fengshui/stream-response';
import { isAIEnabled } from '@/lib/interpret/client';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EVENTS: EventType[] = ['moveIn', 'open', 'marry', 'renovate'];

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const language = normalizeFengshuiLanguage(body.language);
  const eventType = body.eventType as EventType;
  const startDate = typeof body.startDate === 'string' ? body.startDate : '';
  const endDate = typeof body.endDate === 'string' ? body.endDate : '';
  const birthYear = body.birthYear === undefined || body.birthYear === '' ? undefined : Number(body.birthYear);
  const question = questionFrom(body.question);

  if (!EVENTS.includes(eventType)
    || (birthYear !== undefined && !Number.isInteger(birthYear))) {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }
  if (question.length > 200) {
    return Response.json({ error: fengshuiMessage(language, 'questionTooLong') }, { status: 400 });
  }

  let result;
  const input = { eventType, startDate, endDate, birthYear };
  try {
    result = calcDate(input);
  } catch {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }

  const auth = await requireApiUser();
  if (auth.response) {
    return auth.response.status === 401
      ? Response.json({ error: fengshuiMessage(language, 'login') }, { status: 401 })
      : auth.response;
  }
  if (!auth.user) return Response.json({ error: fengshuiMessage(language, 'login') }, { status: 401 });

  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-date',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;

  return createFengshuiStreamResponse({
    request: req,
    language,
    userId: auth.user.id,
    feature: 'fengshui-date',
    mode: 'fengshui-date',
    readingMode: 'date',
    context: { mode: 'fengshui-date', input, result, question: question || undefined },
    requestInput: input,
    result,
    question,
    fallbackQuestion: `${startDate} 至 ${endDate} · 历法参考`,
    reservation: entitlement.reservation,
  });
}
