import { NextResponse } from "next/server";
import { generateLocationAdjustedZiweiChart } from "@/lib/ziwei/time-policy";
import { requireApiUser } from "@/lib/server/security";

export async function POST(req: Request) {
  // 单独解析 body: parse 失败 → 400, 业务错误 → 400/500
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const body = raw as {
      year?: number | string;
      month?: number | string;
      day?: number | string;
      hour?: number | string;
      minute?: number | string;
      gender?: 'male' | 'female';
      longitude?: number | string;
      timeZone?: number | string;
      standardMeridian?: number | string;
    };
    const yearNum = Number(body.year);
    const monthNum = Number(body.month);
    const dayNum = Number(body.day);
    const hourNum = Number(body.hour);
    const minuteNum = Number(body.minute ?? 0);
    const gender = body.gender;

    if (!Number.isFinite(yearNum) || !Number.isFinite(monthNum) || !Number.isFinite(dayNum) || hourNum === undefined || !gender) {
      return NextResponse.json({ error: "缺少必填字段 (year/month/day/hour/gender)" }, { status: 400 });
    }
    if (gender !== "male" && gender !== "female") {
      return NextResponse.json({ error: "gender 必须是 male 或 female" }, { status: 400 });
    }
    if (!Number.isFinite(yearNum) || yearNum < 1900 || yearNum > 2100) {
      return NextResponse.json({ error: "year 必须在 1900-2100 之间" }, { status: 400 });
    }
    if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
      return NextResponse.json({ error: "month 必须在 1-12 之间" }, { status: 400 });
    }
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > daysInMonth) {
      return NextResponse.json({ error: `day 必须在 1-${daysInMonth} 之间` }, { status: 400 });
    }
    if (!Number.isInteger(hourNum) || hourNum < 0 || hourNum > 23) {
      return NextResponse.json({ error: "hour 必须在 0-23 之间" }, { status: 400 });
    }
    if (!Number.isInteger(minuteNum) || minuteNum < 0 || minuteNum > 59) {
      return NextResponse.json({ error: "minute 必须在 0-59 之间" }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const longitude = body.longitude === undefined || body.longitude === '' ? undefined : Number(body.longitude);
    const timeZone = body.timeZone === undefined || body.timeZone === '' ? undefined : Number(body.timeZone);
    const standardMeridian = body.standardMeridian === undefined || body.standardMeridian === ''
      ? undefined
      : Number(body.standardMeridian);
    if (longitude !== undefined && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
      return NextResponse.json({ error: "longitude 必须在 -180 到 180 之间" }, { status: 400 });
    }
    if (timeZone !== undefined && (!Number.isFinite(timeZone) || timeZone < -12 || timeZone > 14)) {
      return NextResponse.json({ error: "timeZone 必须在 -12 到 14 之间" }, { status: 400 });
    }
    if (standardMeridian !== undefined && (!Number.isFinite(standardMeridian) || standardMeridian < -180 || standardMeridian > 180)) {
      return NextResponse.json({ error: "standardMeridian 必须在 -180 到 180 之间" }, { status: 400 });
    }

    const chart = generateLocationAdjustedZiweiChart({
      year: yearNum,
      month: monthNum,
      day: dayNum,
      hour: hourNum,
      minute: minuteNum,
      gender,
      longitude,
      timeZone,
      standardMeridian,
    });
    return NextResponse.json(chart);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "排盘失败" },
      { status: 500 }
    );
  }
}
