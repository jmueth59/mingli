// GET /api/huangli?date=YYYY-MM-DD  (默认今日)
import { NextRequest } from 'next/server';
import { getHuangli, getTodayHuangli, type HuangliLanguage } from '@/lib/huangli/huangli';

function isInputError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /date|year|month|day|Gregorian|日期/.test(message);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get('date');
  const requestedLanguage = searchParams.get('language');
  if (requestedLanguage && requestedLanguage !== 'zh' && requestedLanguage !== 'en') {
    return Response.json({ error: 'language must be zh or en' }, { status: 400 });
  }
  const language: HuangliLanguage = requestedLanguage === 'en' ? 'en' : 'zh';
  try {
    let result;
    if (dateStr) {
      const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) {
        return Response.json(
          { error: language === 'en' ? 'date format must be YYYY-MM-DD' : '日期格式必须为 YYYY-MM-DD' },
          { status: 400 },
        );
      }
      result = getHuangli(parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), language);
    } else {
      result = getTodayHuangli(language);
    }
    return Response.json(result);
  } catch (e) {
    return Response.json(
      {
        error: isInputError(e)
          ? (language === 'en' ? 'Invalid Gregorian date or supported range.' : '公历日期无效或超出支持范围。')
          : (language === 'en' ? 'Almanac lookup failed.' : '黄历查询失败。'),
      },
      { status: isInputError(e) ? 400 : 500 }
    );
  }
}
