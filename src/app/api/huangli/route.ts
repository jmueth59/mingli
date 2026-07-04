// GET /api/huangli?date=YYYY-MM-DD  (默认今日)
import { NextRequest } from 'next/server';
import { getHuangli, getTodayHuangli } from '@/lib/huangli/huangli';

function isInputError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /date|year|month|day|Gregorian|日期/.test(message);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get('date');
  try {
    let result;
    if (dateStr) {
      const m = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (!m) return Response.json({ error: 'date 格式: YYYY-MM-DD' }, { status: 400 });
      result = getHuangli(parseInt(m[1]), parseInt(m[2]), parseInt(m[3]));
    } else {
      result = getTodayHuangli();
    }
    return Response.json(result);
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : '黄历查询失败' },
      { status: isInputError(e) ? 400 : 500 }
    );
  }
}
