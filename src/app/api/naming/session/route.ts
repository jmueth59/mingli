// POST /api/naming/session
// - 创建一个新的起名协作 session
// - 返回 session_id + invite_code + session link
// - 需要登录 (owner 是付费发起人)

import { NextRequest } from 'next/server';
import { requireApiUser } from '@/lib/server/security';
import {
  createNamingSession,
  type Gender,
} from '@/lib/naming-collab/session';

interface RequestBody {
  surname?: unknown;
  gender?: unknown;
  birth?: {
    year?: unknown;
    month?: unknown;
    day?: unknown;
    hour?: unknown;
    minute?: unknown;
  };
  longitude?: unknown;
  trueSolarTime?: unknown;
  visibility?: unknown;
  ttlDays?: unknown;
}

const HAN_SURNAME = /^\p{Script=Han}{1,2}$/u;

function errResp(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

export async function POST(req: NextRequest): Promise<Response> {
  const { user, response } = await requireApiUser();
  if (response) return response;
  if (!user) return errResp('请先注册或登录', 401);

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return errResp('Invalid JSON', 400);
  }

  // 校验
  const surname = typeof body.surname === 'string' ? body.surname.trim() : '';
  if (!HAN_SURNAME.test(surname)) {
    return errResp('请输入 1-2 个汉字的姓氏', 400);
  }
  const gender = body.gender;
  if (gender !== 'male' && gender !== 'female') {
    return errResp('性别必须为 male 或 female', 400);
  }

  const b = body.birth;
  if (!b) return errResp('缺少 birth 字段', 400);
  const year = Number(b.year);
  const month = Number(b.month);
  const day = Number(b.day);
  const hour = Number(b.hour);
  const minute = b.minute === undefined ? 0 : Number(b.minute);

  if (
    !Number.isInteger(year) || year < 1900 || year > 2100 ||
    !Number.isInteger(month) || month < 1 || month > 12 ||
    !Number.isInteger(day) || day < 1 || day > 31 ||
    !Number.isInteger(hour) || hour < 0 || hour > 23 ||
    !Number.isInteger(minute) || minute < 0 || minute > 59
  ) {
    return errResp('请输入有效的出生日期和时间', 400);
  }

  const longitude =
    body.longitude === undefined || body.longitude === null
      ? undefined
      : Number(body.longitude);
  if (longitude !== undefined && !Number.isFinite(longitude)) {
    return errResp('经度数据无效', 400);
  }

  const trueSolarTime = Boolean(body.trueSolarTime);

  let visibility: 'private' | 'unlisted' | 'public' | undefined;
  if (body.visibility === 'private' || body.visibility === 'unlisted' || body.visibility === 'public') {
    visibility = body.visibility;
  }

  const ttlDays =
    body.ttlDays === undefined
      ? undefined
      : Number(body.ttlDays);
  if (ttlDays !== undefined && (!Number.isInteger(ttlDays) || ttlDays < 1 || ttlDays > 365)) {
    return errResp('有效期需在 1-365 天之间', 400);
  }

  try {
    const result = await createNamingSession({
      ownerUserId: user.id,
      surname,
      gender: gender as Gender,
      birth: { year, month, day, hour, minute },
      longitude,
      trueSolarTime,
      visibility,
      ttlDays,
    });

    return Response.json({
      ok: true,
      sessionId: result.session.id,
      inviteCode: result.inviteCode,
      shareUrl: `/naming/collab/${result.session.id}`,
      expiresAt: result.session.expiresAt,
    });
  } catch (e: any) {
    console.error('createNamingSession failed', e);
    return errResp('创建 session 失败', 500);
  }
}