import { calcSha } from '@/lib/fengshui/sha';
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
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const question = questionFrom(body.question);

  if (description.length < 10 || description.length > 1000) {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }
  if (question.length > 200) {
    return Response.json({ error: fengshuiMessage(language, 'questionTooLong') }, { status: 400 });
  }

  const auth = await requireApiUser();
  if (auth.response) {
    return auth.response.status === 401
      ? Response.json({ error: fengshuiMessage(language, 'login') }, { status: 401 })
      : auth.response;
  }
  if (!auth.user) return Response.json({ error: fengshuiMessage(language, 'login') }, { status: 401 });

  const input = { description };
  const result = calcSha(input);
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-sha',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;

  return createFengshuiStreamResponse({
    request: req,
    language,
    userId: auth.user.id,
    feature: 'fengshui-sha',
    mode: 'fengshui-sha',
    readingMode: 'sha',
    context: { mode: 'fengshui-sha', input, result, question: question || undefined },
    requestInput: input,
    result,
    question,
    fallbackQuestion: `空间观察 · ${description.slice(0, 30)}`,
    reservation: entitlement.reservation,
  });
}
