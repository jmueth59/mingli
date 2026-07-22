import fs from 'node:fs';
import path from 'node:path';
import * as lunar from 'lunar-javascript';
import { getHuangli, getHuangliDateKey } from '../src/lib/huangli/huangli';
import { getDateKeyInTimeZone, getQianByDate } from '../src/lib/qian/qian-list';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const nearShanghaiMidnight = new Date('2026-07-03T16:30:00.000Z');
assertEqual('qian date key uses Asia/Shanghai', getDateKeyInTimeZone(nearShanghaiMidnight), '2026-07-04');
assertEqual('huangli date key uses Asia/Shanghai', getHuangliDateKey(nearShanghaiMidnight), '2026-07-04');
assertEqual('utc date key can differ before Shanghai midnight', getDateKeyInTimeZone(nearShanghaiMidnight, 'UTC'), '2026-07-03');

const qianA = getQianByDate('2026-07-04');
const qianB = getQianByDate('2026-07-04');
const qianNext = getQianByDate('2026-07-05');
assertEqual('same day qian stable', qianA.id, qianB.id);
assert(qianA.id >= 1 && qianA.id <= 50, 'daily qian id should be inside library range');
assert(qianNext.id >= 1 && qianNext.id <= 50, 'next day qian id should be inside library range');

const huangli = getHuangli(2026, 7, 4);
assertEqual('huangli locale', huangli.locale, 'zh');
assertEqual('huangli solar year', huangli.solar.year, 2026);
assertEqual('huangli solar month', huangli.solar.month, 7);
assertEqual('huangli solar day', huangli.solar.day, 4);
assert(huangli.lunar.ganzhi.includes('年'), 'huangli should include readable ganzhi');
assert(Array.isArray(huangli.yi), 'huangli yi should be an array');
assert(Array.isArray(huangli.ji), 'huangli ji should be an array');
assertEqual('huangli hourly count', huangli.hours.length, 12);
assertEqual('huangli source', huangli.method.source, 'lunar-javascript');
assertEqual('huangli source version', huangli.method.sourceVersion, '1.7.7');
assertEqual('huangli makes no outcome claims', huangli.method.outcomeClaims, false);
assert(huangli.limitations.some((item) => item.includes('不构成结果预测')), 'huangli should disclose its cultural-reference boundary');
assert(huangli.position.fuDescription.length > 0, 'fortune-spirit direction description should be present');
assertEqual('day stem and branch phases', huangli.wuxing, '土 · 木');

const Solar = (lunar as any).Solar;
const sourceLunar = Solar.fromYmd(2026, 7, 4).getLunar();
const sourceTimes = sourceLunar.getTimes().slice(0, 12);
for (let index = 0; index < 12; index += 1) {
  const actual = huangli.hours[index];
  const source = sourceTimes[index];
  assertEqual(`hour ${index} zhi`, actual.zhi, source.getZhi());
  assertEqual(`hour ${index} ganzhi`, actual.ganZhi, source.getGanZhi());
  assertEqual(`hour ${index} tian shen`, actual.tianShen, source.getTianShen());
  assertEqual(`hour ${index} tian shen type`, actual.tianShenType, source.getTianShenType());
  assertEqual(`hour ${index} luck`, actual.luck, source.getTianShenLuck());
  assertEqual(`hour ${index} yi`, JSON.stringify(actual.yi), JSON.stringify(source.getYi()));
  assertEqual(`hour ${index} ji`, JSON.stringify(actual.ji), JSON.stringify(source.getJi()));
}
assertEqual('first hour zhi', huangli.hours[0]?.zhi, '子');
assertEqual('last hour zhi', huangli.hours[11]?.zhi, '亥');
assertEqual('first hour ganzhi fixture', huangli.hours[0]?.ganZhi, '甲子');
assertEqual('first hour tian shen fixture', huangli.hours[0]?.tianShen, '司命');
assertEqual('first hour native luck fixture', huangli.hours[0]?.luck, '吉');
assert(!huangli.hours.some((hour) => hour.luck === '平'), 'hourly classification must not invent a neutral category');
const hourlySignatures = new Set(huangli.hours.map((hour) => `${hour.ganZhi}|${hour.yi.join(',')}|${hour.ji.join(',')}`));
assert(hourlySignatures.size > 1, '12 shichen must not repeat a single midnight record');

const english = getHuangli(2026, 7, 4, 'en');
const cjk = /[\u3400-\u9fff]/;
assertEqual('English locale', english.locale, 'en');
assert(english.xiu.name.endsWith('Mansion'), 'English lunar mansion should use a curated name');
assert(!cjk.test(english.pengzu.gan + english.pengzu.zhi), 'English Pengzu aphorisms should not mix Chinese text');
assert(!cjk.test(english.position.tai), 'English fetal-position field should not mix Chinese text');
assert(english.hours.every((hour) => !cjk.test(`${hour.ganZhi}${hour.tianShen}${hour.tianShenType}${hour.luck}${hour.yi.join('')}${hour.ji.join('')}`)), 'English shichen rows should not mix Chinese text');
assert(english.hours.every((hour) => ['Favorable', 'Unfavorable'].includes(hour.luck)), 'English shichen luck should use transparent classifications');
assertEqual('English day stem and branch phases', english.wuxing, 'Earth · Wood');
const englishTerms = `${english.yi.join('|')}|${english.ji.join('|')}|${english.hours.flatMap((hour) => [...hour.yi, ...hour.ji]).join('|')}`;
assert(!englishTerms.includes('Everything Sucks'), 'English output must replace the dependency\'s unprofessional translation');
assert(!englishTerms.includes('Consecretion'), 'English output must correct the dependency\'s consecration typo');

let invalidDateRejected = false;
try {
  getHuangli(2026, 2, 30);
} catch {
  invalidDateRejected = true;
}
assert(invalidDateRejected, 'invalid Gregorian date should be rejected');

let outOfRangeRejected = false;
try {
  getHuangli(1800, 1, 1);
} catch {
  outOfRangeRejected = true;
}
assert(outOfRangeRejected, 'out-of-range huangli date should be rejected');

const huangliSource = fs.readFileSync(path.join(process.cwd(), 'src/lib/huangli/huangli.ts'), 'utf8');
const dailyCardSource = fs.readFileSync(path.join(process.cwd(), 'src/components/daily-qian-card.tsx'), 'utf8');
assert(!huangliSource.includes('luckFromYiJi'), 'custom Yi/Ji luck heuristic must stay removed');
assert(!huangliSource.includes('getTimeYi(i)'), 'hourly Yi must not call the parameterless API with a fake index');
assert(!dailyCardSource.includes('"Best"') && !dailyCardSource.includes('"Worst"'), 'daily English labels must not make deterministic best/worst claims');

console.log(JSON.stringify({
  ok: true,
  checks: {
    shanghaiDateKey: getDateKeyInTimeZone(nearShanghaiMidnight),
    dailyQian: {
      date: '2026-07-04',
      id: qianA.id,
      number: qianA.number,
      title: qianA.title,
      nextDayId: qianNext.id,
    },
    huangli: {
      solar: huangli.solar,
      ganzhi: huangli.lunar.ganzhi,
      yiCount: huangli.yi.length,
      jiCount: huangli.ji.length,
      hours: huangli.hours.length,
      uniqueHourlySignatures: hourlySignatures.size,
      firstHour: huangli.hours[0],
      source: `${huangli.method.source}@${huangli.method.sourceVersion}`,
    },
    english: {
      xiu: english.xiu,
      firstHour: english.hours[0],
      tai: english.position.tai,
    },
    invalidDateRejected,
    outOfRangeRejected,
  },
}, null, 2));
