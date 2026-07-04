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
assertEqual('huangli solar year', huangli.solar.year, 2026);
assertEqual('huangli solar month', huangli.solar.month, 7);
assertEqual('huangli solar day', huangli.solar.day, 4);
assert(huangli.lunar.ganzhi.includes('年'), 'huangli should include readable ganzhi');
assert(Array.isArray(huangli.yi), 'huangli yi should be an array');
assert(Array.isArray(huangli.ji), 'huangli ji should be an array');
assertEqual('huangli hourly count', huangli.hours.length, 12);
assertEqual('first hour zhi', huangli.hours[0]?.zhi, '子');
assertEqual('last hour zhi', huangli.hours[11]?.zhi, '亥');
assert(huangli.hours.every((hour) => ['吉', '平', '凶'].includes(hour.luck)), 'hourly luck should use known labels');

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
    },
    invalidDateRejected,
    outOfRangeRejected,
  },
}, null, 2));
