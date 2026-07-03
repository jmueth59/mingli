import { NextResponse } from "next/server";
import { generateChart } from "@/lib/ziwei/algorithm";
import type { BirthInfo } from "@/lib/ziwei/types";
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
    const body = raw as { year?: number | string; month?: number | string; day?: number | string; hour?: number | string; gender?: 'male' | 'female'; longitude?: number | string };
    const yearNum = Number(body.year);
    const monthNum = Number(body.month);
    const dayNum = Number(body.day);
    const hourNum = Number(body.hour);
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
    if (!Number.isFinite(hourNum) || hourNum < 0 || hourNum > 12) {
      return NextResponse.json({ error: "hour 必须是 0-12 的时辰索引 (0=早子, 12=晚子)" }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const birth: BirthInfo = {
      year: yearNum,
      month: monthNum,
      day: dayNum,
      hour: hourNum,
      gender,
      longitude: body.longitude ? Number(body.longitude) : undefined,
    };

    const chart = generateChart(birth);
    return NextResponse.json(chart);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "排盘失败" },
      { status: 500 }
    );
  }
}
