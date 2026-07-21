import { calcBazhai } from '@/lib/fengshui/bazhai';
import {
  createFengshuiStreamResponse,
  fengshuiMessage,
  normalizeFengshuiLanguage,
  questionFrom,
} from '@/lib/fengshui/stream-response';
import type { CardinalDirection, Gender } from '@/lib/fengshui/types';
import { isAIEnabled } from '@/lib/interpret/client';
import { reserveAiEntitlement } from '@/lib/payment/entitlements';
import { requireApiUser } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DIRECTIONS: CardinalDirection[] = ['北', '南', '东', '西', '东南', '西南', '东北', '西北'];

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const language = normalizeFengshuiLanguage(body.language);
  const year = Number(body.year);
  const gender = body.gender as Gender;
  const sittingMountain = body.sittingMountain as CardinalDirection | undefined;
  const question = questionFrom(body.question);

  if (!Number.isInteger(year) || year < 1900 || year > 2100 || !['male', 'female'].includes(gender)) {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }
  if (sittingMountain !== undefined && !DIRECTIONS.includes(sittingMountain)) {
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

  const input = { year, gender, sittingMountain, question: question || undefined };
  const result = calcBazhai(input);
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-bazhai',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;

  return createFengshuiStreamResponse({
    request: req,
    language,
    userId: auth.user.id,
    feature: 'fengshui-bazhai',
    mode: 'fengshui-bazhai',
    readingMode: 'bazhai',
    context: { mode: 'fengshui-bazhai', input, result, question: question || undefined },
    requestInput: input,
    result,
    question,
    fallbackQuestion: `${year} · ${gender} · 八宅命卦`,
    reservation: entitlement.reservation,
  });
}
