import { NextResponse } from "next/server";
import { generateChart } from "@/lib/ziwei/algorithm";
import type { BirthInfo } from "@/lib/ziwei/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { year, month, day, hour, gender, longitude } = body;

    if (!year || !month || !day || hour === undefined || !gender) {
      return NextResponse.json({ error: "缺少必填字段 (year/month/day/hour/gender)" }, { status: 400 });
    }
    if (gender !== "male" && gender !== "female") {
      return NextResponse.json({ error: "gender 必须是 male 或 female" }, { status: 400 });
    }
    if (hour < 0 || hour > 11) {
      return NextResponse.json({ error: "hour 必须是 0-11 的时辰支" }, { status: 400 });
    }
    if (year < 1900 || year > 2100) {
      return NextResponse.json({ error: "year 必须在 1900-2100 之间" }, { status: 400 });
    }

    const birth: BirthInfo = {
      year: Number(year),
      month: Number(month),
      day: Number(day),
      hour: Number(hour),
      gender,
      longitude: longitude ? Number(longitude) : undefined,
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
