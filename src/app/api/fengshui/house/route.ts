import { calcHouse } from '@/lib/fengshui/house';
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
  const sittingMountain = body.sittingMountain as CardinalDirection;
  const facing = body.facing as CardinalDirection | undefined;
  const residentBirthYear = body.residentBirthYear === undefined || body.residentBirthYear === ''
    ? undefined
    : Number(body.residentBirthYear);
  const residentGender = body.residentGender as Gender | undefined;
  const layoutDescription = typeof body.layoutDescription === 'string' ? body.layoutDescription.trim() : '';
  const question = questionFrom(body.question);

  const residentPairValid = (residentBirthYear === undefined && residentGender === undefined)
    || (Number.isInteger(residentBirthYear) && residentBirthYear! >= 1900 && residentBirthYear! <= 2100
      && (residentGender === 'male' || residentGender === 'female'));
  if (!DIRECTIONS.includes(sittingMountain)
    || (facing !== undefined && !DIRECTIONS.includes(facing))
    || !residentPairValid
    || layoutDescription.length > 1000) {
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

  const input = {
    sittingMountain,
    facing,
    residentBirthYear,
    residentGender,
    layoutDescription: layoutDescription || undefined,
    question: question || undefined,
  };
  let result;
  try {
    result = calcHouse(input);
  } catch {
    return Response.json({ error: fengshuiMessage(language, 'invalid') }, { status: 400 });
  }
  const entitlement = await reserveAiEntitlement({
    userId: auth.user.id,
    feature: 'fengshui-house',
    charge: isAIEnabled(),
  });
  if (!entitlement.ok) return entitlement.response;

  return createFengshuiStreamResponse({
    request: req,
    language,
    userId: auth.user.id,
    feature: 'fengshui-house',
    mode: 'fengshui-house',
    readingMode: 'house',
    context: { mode: 'fengshui-house', input, result, question: question || undefined },
    requestInput: input,
    result,
    question,
    fallbackQuestion: `${result.zhaiGua} · 坐向核对`,
    reservation: entitlement.reservation,
  });
}
