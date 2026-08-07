import { calcFlyingStar } from '@/lib/fengshui/flying-star';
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

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const language = normalizeFengshuiLanguage(body.language);
  const date = typeof body.date === 'string' ? body.date : '';
  const question = questionFrom(body.question);
  if (question.length > 200) {
    return Response.json({ error: fengshuiMessage(language, 'questionTooLong') }, { status: 400 });
  }

  const input = { date };
  let result;
  try {
    result = calcFlyingStar(input);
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
    feature: 'fengshui-flying-star',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;

  return createFengshuiStreamResponse({
    request: req,
    language,
    userId: auth.user.id,
    feature: 'fengshui-flying-star',
    mode: 'fengshui-flying-star',
    readingMode: 'flying-star',
    context: { mode: 'fengshui-flying-star', input, result, question: question || undefined },
    requestInput: input,
    result,
    question,
    fallbackQuestion: `${date} · 流年九宫飞星`,
    reservation: entitlement.reservation,
  });
}
