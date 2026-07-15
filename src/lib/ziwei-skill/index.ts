// mingli 紫微+八字 综合分析 skill
// 基于 dzcmemory-web/bazi-ziwei-skill (MIT 算法 + prompts)
// 直接 import 算法层 .ts, 不走子进程

import 'server-only';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createChart } from './calculator/yiqi-core';
import { getZhiCangGanFull } from './calculator/yiqi-core/bazi';
import { enrichBazi } from './calculator/bazi-enrich/enrich';

// ================ Types ================

export type Gender = 'male' | 'female';
export type AnalysisMode = 'bazi' | 'ziwei' | 'zonghe-long' | 'zonghe-poster';

export interface BirthInfo {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: Gender;
  isLunar?: boolean;
  timeZone?: number;  // 默认 8 (Asia/Shanghai)
  trueSolarTime?: boolean;
  longitude?: number;
  standardMeridian?: number;
}

// ================ 算法层 wrapper ================

/** 排盘: 生辰 → 完整 JSON (含 bazi.enrichment + ziwei 12 宫) */
export function runChart(birth: BirthInfo): any {
  const chart: any = createChart({
    year: birth.year,
    month: birth.month,
    day: birth.day,
    hour: birth.hour,
    minute: birth.minute,
    isLunar: birth.isLunar ?? false,
    gender: birth.gender,
    timeZone: birth.timeZone ?? 8,
    trueSolarTime: birth.trueSolarTime,
    longitude: birth.longitude,
    standardMeridian: birth.standardMeridian,
  } as any);

  // 附加地支藏干 (含十神)
  const dm = chart.bazi.dayMaster;
  const z = chart.bazi.siZhu;
  chart.bazi.cangGan = {
    year: getZhiCangGanFull(z.year.zhi, dm),
    month: getZhiCangGanFull(z.month.zhi, dm),
    day: getZhiCangGanFull(z.day.zhi, dm),
    hour: getZhiCangGanFull(z.hour.zhi, dm),
  };

  // 补 endAge 字段
  if (chart.bazi.dayun && Array.isArray(chart.bazi.dayun)) {
    for (const d of chart.bazi.dayun) {
      if (d.startAge !== undefined && d.endAge === undefined) {
        d.endAge = d.startAge + 9;
      }
    }
  }

  // enrichBazi 补层
  const siZhuForEnrich = {
    '年': chart.bazi.siZhu.year,
    '月': chart.bazi.siZhu.month,
    '日': chart.bazi.siZhu.day,
    '时': chart.bazi.siZhu.hour,
  };
  chart.bazi.enrichment = enrichBazi(siZhuForEnrich);

  return chart;
}

// ================ dump-text (内联移植自 dzcmemory) ================

const DIZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

function dumpZiwei(z: any, bi: BirthInfo): string[] {
  const lines: string[] = [];
  lines.push('紫微斗数命盘');
  lines.push('│');
  lines.push('├基本信息');
  lines.push(`│ ├性别 : ${bi.gender === 'male' ? '男' : '女'}`);
  lines.push(`│ ├阳历 : ${bi.year}-${String(bi.month).padStart(2,'0')}-${String(bi.day).padStart(2,'0')} ${String(bi.hour).padStart(2,'0')}:${String(bi.minute).padStart(2,'0')}`);
  if (z.lunarDate) {
    lines.push(`│ ├农历 : ${z.lunarDate.year}年${z.lunarDate.monthCn}月${z.lunarDate.dayCn}`);
  }
  if (z.siZhu) {
    const sz = z.siZhu;
    lines.push(`│ ├节气四柱 : ${sz.year.gan}${sz.year.zhi} ${sz.month.gan}${sz.month.zhi} ${sz.day.gan}${sz.day.zhi} ${sz.hour.gan}${sz.hour.zhi}`);
  }
  lines.push(`│ ├阴阳 : ${z.yinYang || ''}`);
  lines.push(`│ ├五行局 : ${z.wuXingJu?.name || ''}`);
  const mingDizhi = z.gongs.find((gong: any) => gong?.gong === '命宫')?.dizhi;
  const shenDizhi = DIZHI[z.shenGongIndex];
  lines.push(`│ └命宫=${mingDizhi}  身宫=${shenDizhi}`);
  lines.push('│');

  const allSihua: string[] = [];
  for (const g of z.gongs) {
    for (const s of g.sihua || []) {
      allSihua.push(`${s.star}${s.hua}`);
    }
  }
  if (allSihua.length > 0) {
    lines.push('├生年四化');
    lines.push(`│ └${allSihua.join(' · ')}`);
    lines.push('│');
  }

  lines.push('├命盘十二宫');
  z.gongs.forEach((g: any, idx: number) => {
    const isLast = idx === z.gongs.length - 1;
    const prefix = isLast ? '│ └' : '│ ├';
    const childPrefix = isLast ? '│   ' : '│ │ ';
    const isMing = g.gong === '命宫';
    const isShen = g.dizhi === shenDizhi;
    const marks: string[] = [];
    if (isMing) marks.push('[命]');
    if (isShen && !isMing) marks.push('[身]');
    const gongName = g.gong.endsWith('宫') ? g.gong : g.gong + '宫';
    lines.push(`${prefix}${gongName}[${g.tiangan}${g.dizhi}]${marks.join('')}`);
    const main = g.mainStars && g.mainStars.length > 0 ? g.mainStars.join('·') : '无主星';
    lines.push(`${childPrefix}├主星 : ${main}`);
    const aux = g.auxStars && g.auxStars.length > 0 ? g.auxStars.join('·') : '无';
    lines.push(`${childPrefix}├辅星 : ${aux}`);
    if (g.sihua && g.sihua.length > 0) {
      lines.push(`${childPrefix}├生年四化 : ${g.sihua.map((s:any)=>s.star+s.hua).join('·')}`);
    }
    if (g.daXian) {
      const dxMark = g.daXian.isCurrent ? '★当前' : '';
      lines.push(`${childPrefix}├大限 : ${g.daXian.startAge}-${g.daXian.endAge}虚岁 ${dxMark}`);
    }
    if (g.liuNian && g.liuNian.length > 0) {
      lines.push(`${childPrefix}└流年 : ${g.liuNian.join('·')}虚岁`);
    }
    if (!isLast) lines.push('│ │');
  });

  return lines;
}

function dumpBazi(b: any): string[] {
  const lines: string[] = [];
  lines.push('');
  lines.push('八字命盘');
  lines.push('│');

  const sz = b.siZhu;
  const ss = b.shiShen;
  const zs = b.zhangSheng || {};
  const zz = b.enrichment?.自坐 || {};
  const ny = b.naYin || {};
  const cg = b.cangGan || {};

  lines.push('├四柱');
  const cols = ['年','月','日','时'];
  const pillarKeys = ['year','month','day','hour'];
  const cangGanFmt = (pk: string): string => {
    const arr = cg[pk];
    if (!Array.isArray(arr)) return '';
    return arr.map((x:any)=>`${x.gan}(${x.shiShen||''})`).join(' ');
  };
  for (let i = 0; i < 4; i++) {
    const isLast = i === 3;
    const pre = isLast ? '│ └' : '│ ├';
    const subPre = isLast ? '│   ' : '│ │ ';
    const pk = pillarKeys[i];
    const sx = ss[pk] || '';
    const isDay = pk === 'day';
    const tag = isDay ? `[日主]` : `[${sx}]`;
    lines.push(`${pre}${cols[i]}柱 : ${sz[pk].gan}${sz[pk].zhi} ${tag}`);
    if (cg[pk]) lines.push(`${subPre}├藏干 : ${cangGanFmt(pk)}`);
    lines.push(`${subPre}├星运 : ${zs[pk] || '-'}`);
    lines.push(`${subPre}├自坐 : ${zz[cols[i]] || zz[pk] || '-'}`);
    lines.push(`${subPre}└纳音 : ${ny[pk] || '-'}`);
    if (!isLast) lines.push('│ │');
  }
  lines.push('│');

  if (b.dayun && b.dayun.length > 0) {
    lines.push(`├大运 (起运 ${b.dayunStart}岁)`);
    b.dayun.slice(0, 10).forEach((d: any, i: number) => {
      const isLast = i === Math.min(9, b.dayun.length - 1);
      const pre = isLast ? '│ └' : '│ ├';
      const dxTag = `${d.ganShiShen||''}/${d.zhiShiShen||''}`;
      lines.push(`${pre}${d.startYear}-${d.endYear}  ${d.ganZhi.gan}${d.ganZhi.zhi}  (${dxTag})`);
    });
    lines.push('│');
  }

  // enrichBazi 输出
  if (b.enrichment) {
    const e = b.enrichment;
    if (e.格局?.primary) {
      lines.push('├格局');
      lines.push(`│ ├主格 : ${e.格局.primary}`);
      lines.push(`│ ├依据 : ${e.格局.basis || '-'}`);
      lines.push(`│ └置信度 : ${e.格局.confidence || '-'}`);
      lines.push('│');
    }
    if (e.旺衰?.verdict) {
      lines.push(`├旺衰 : ${e.旺衰.verdict}（分值 ${e.旺衰.score}，置信度 ${e.旺衰.confidence}）`);
    }
    if (Array.isArray(e.调候用神) && e.调候用神.length > 0) {
      lines.push(`├调候用神 : ${e.调候用神.join('、')}`);
    }
    if (e.五行统计) {
      lines.push(`├最旺五行 : ${(e.五行统计.strongest || []).join('、') || '-'}`);
      lines.push(`├表层五行计数 : ${Object.entries(e.五行统计.surface || {}).map(([key, value]) => `${key}${value}`).join('、')}`);
    }
    if (e.五行旺相) {
      lines.push('├五行旺相');
      for (const [k, v] of Object.entries(e.五行旺相)) {
        lines.push(`│ ├${k} : ${v}`);
      }
      lines.push('│');
    }
    if (Array.isArray(e.天干关系) && e.天干关系.length > 0) {
      lines.push('├天干关系');
      e.天干关系.forEach((relation: any, index: number) => {
        const prefix = index === e.天干关系.length - 1 ? '│ └' : '│ ├';
        lines.push(`${prefix}${(relation.gans || []).join('')} ${relation.type}（${(relation.pillars || []).join('、')}）`);
      });
      lines.push('│');
    }
    if (Array.isArray(e.地支关系) && e.地支关系.length > 0) {
      lines.push('├地支关系');
      e.地支关系.forEach((relation: any, index: number) => {
        const prefix = index === e.地支关系.length - 1 ? '│ └' : '│ ├';
        lines.push(`${prefix}${(relation.zhi || []).join('')} ${relation.type}${relation.detail ? `（${relation.detail}）` : ''}（${(relation.pillars || []).join('、')}）`);
      });
      lines.push('│');
    }
  }

  return lines;
}

/** JSON → 文墨天机风格树状文本 (LLM 友好) */
export function dumpText(chart: any, birth: BirthInfo): string {
  const adjustment = chart.timeAdjustment;
  const effective = chart.effectiveBirthInfo;
  const correctionLines = adjustment && effective ? [
    '时间校正',
    `│ ├钟表时间 : ${birth.year}-${String(birth.month).padStart(2, '0')}-${String(birth.day).padStart(2, '0')} ${String(birth.hour).padStart(2, '0')}:${String(birth.minute).padStart(2, '0')}`,
    `│ ├真太阳时 : ${effective.year}-${String(effective.month).padStart(2, '0')}-${String(effective.day).padStart(2, '0')} ${String(effective.hour).padStart(2, '0')}:${String(effective.minute).padStart(2, '0')}`,
    `│ └经度 : ${adjustment.longitude < 0 ? '西经' : '东经'} ${Math.abs(adjustment.longitude)}° · 总校正 ${adjustment.totalCorrectionMinutes} 分钟`,
    '│',
  ] : [];
  const lines = [
    ...correctionLines,
    ...dumpZiwei(chart.ziwei, birth),
    ...dumpBazi(chart.bazi),
  ];
  return lines.join('\n');
}

// ================ Prompts loader ================

const PROMPTS_DIR = join(process.cwd(), 'src/lib/ziwei-skill/prompts');
const TEMPLATES_DIR = join(process.cwd(), 'src/lib/ziwei-skill/templates');

export function loadPrompt(name: 'bazi' | 'ziwei' | 'zonghe-yinzheng' | 'zonghe-poster'): string {
  const map = {
    'bazi': 'bazi-prompt.md',
    'ziwei': 'ziwei-prompt.md',
    'zonghe-yinzheng': 'zonghe-yinzheng-prompt.md',
    'zonghe-poster': 'zonghe-poster.md',
  };
  return readFileSync(join(PROMPTS_DIR, map[name]), 'utf-8');
}

export function loadPosterTemplate(): string {
  return readFileSync(join(TEMPLATES_DIR, 'report-zonghe-poster.html'), 'utf-8');
}

// ================ Poster HTML render ================

/**
 * 把模板里的 {{xxx}} 占位符替换为 analysis JSON 字段
 * 支持嵌套 (e.g. {{meta.title}}) 和简单 if/else ({{#if xxx}}...{{/if}})
 */
export function renderPoster(template: string, data: Record<string, any>): string {
  let out = template;

  // 处理 {{#if key}}...{{/if}}
  out = out.replace(/\{\{#if\s+([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_m, key, body) => {
    const v = getNested(data, key);
    return v ? body : '';
  });

  // 处理 {{#each arr}}...{{/each}}
  out = out.replace(/\{\{#each\s+([\w.]+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (_m, key, body) => {
    const arr = getNested(data, key);
    if (!Array.isArray(arr)) return '';
    return arr.map((item: any) => {
      // body 里的 {{this}} 或 {{xxx}} 用 item 字段替换
      return body.replace(/\{\{this\}\}/g, String(item)).replace(/\{\{(\w+)\}\}/g, (_mm: string, k: string) => String(item[k] ?? ''));
    }).join('');
  });

  // 处理 {{key}} 或 {{key.nested}}
  out = out.replace(/\{\{([\w.]+)\}\}/g, (_m, key) => {
    const v = getNested(data, key);
    return v === null || v === undefined ? '' : String(v);
  });

  return out;
}

function getNested(obj: any, path: string): any {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

// ================ 主入口 ================

export interface AnalyzeOptions {
  birth: BirthInfo;
  mode: AnalysisMode;
  /** zonghe-yinzheng / zonghe-poster 时必填: bazi + ziwei 独立分析 */
  baziReport?: string;
  ziweiReport?: string;
  /** zonghe-poster 时必填: LLM 输出的 analysis JSON (主轴/阶段/冲突等) */
  posterAnalysis?: Record<string, any>;
  /** zonghe-poster 时必填: 海报年 (e.g. "2026") */
  currentYear?: number;
}

export interface AnalyzeResult {
  /** 完整 chart JSON (bazi + ziwei + enrichment) */
  chartJson: any;
  /** 文本盘 (LLM 友好) */
  chartText: string;
  /** 选用的 prompt (不含 chartText) */
  prompt: string;
  /** 海报 HTML (仅 zonghe-poster 模式) */
  posterHtml?: string;
}

/** 跑算法 + 出文本盘 + 装载对应 prompt + (海报模式) 渲染 HTML */
export function prepareAnalyze(opts: AnalyzeOptions): AnalyzeResult {
  const chartJson = runChart(opts.birth);
  const chartText = dumpText(chartJson, opts.birth);

  let prompt: string;
  let posterHtml: string | undefined;

  switch (opts.mode) {
    case 'bazi':
      prompt = loadPrompt('bazi');
      break;
    case 'ziwei':
      prompt = loadPrompt('ziwei');
      break;
    case 'zonghe-long':
      if (!opts.baziReport || !opts.ziweiReport) {
        throw new Error('zonghe-long 模式需要 baziReport + ziweiReport');
      }
      prompt = loadPrompt('zonghe-yinzheng');
      break;
    case 'zonghe-poster':
      if (!opts.posterAnalysis) {
        throw new Error('zonghe-poster 模式需要 posterAnalysis (LLM 输出的 analysis JSON)');
      }
      prompt = loadPrompt('zonghe-poster');
      const tpl = loadPosterTemplate();
      posterHtml = renderPoster(tpl, opts.posterAnalysis);
      break
  }

  return {
    chartJson,
    chartText,
    prompt,
    posterHtml,
  };
}
