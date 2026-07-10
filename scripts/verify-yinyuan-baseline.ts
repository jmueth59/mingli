import { buildRedPrompt } from '../src/lib/yinyuan/red-prompts';
import { calcRedLine } from '../src/lib/yinyuan/red';
import { getCurrentDateContext } from '../src/lib/current-time';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const femaleLateZi = calcRedLine({
  gender: 'female',
  year: 1995,
  month: 6,
  day: 15,
  hour: 0,
  relationship: 'single',
  focus: 'timing',
  question: '今年是否适合主动认识新朋友?',
});
const currentDate = getCurrentDateContext();
assertEqual('yinyuan current year uses app current date', femaleLateZi.currentYear.year, currentDate.year);
assertEqual('yinyuan yearly window starts at current year', femaleLateZi.yearlyFortune[0]?.year, currentDate.year);
assertEqual('female late zi day master', femaleLateZi.bazi.dayMaster, '戊');
assertEqual('female late zi day zhi', femaleLateZi.bazi.dayZhi, '寅');
assertEqual('female late zi year zhi', femaleLateZi.bazi.yearZhi, '亥');
assertEqual('female late zi taohua zhi', femaleLateZi.taohua.zhi, '子');
assertEqual('female late zi taohua direction', femaleLateZi.taohua.direction, '北');
assertEqual('female yearly fortune count', femaleLateZi.yearlyFortune.length, 5);
assert(femaleLateZi.yearlyFortune.every((item) => item.intensity >= 1 && item.intensity <= 5), 'yearly fortune intensity should stay 1-5');

const maleNoon = calcRedLine({
  gender: 'male',
  year: 1988,
  month: 8,
  day: 8,
  hour: 6,
  relationship: 'complicated',
  focus: 'features',
});
assertEqual('male noon year zhi', maleNoon.bazi.yearZhi, '辰');
assertEqual('male noon taohua zhi', maleNoon.taohua.zhi, '酉');
assertEqual('male noon taohua direction', maleNoon.taohua.direction, '西');
assert(maleNoon.portrait.personality.length > 0, 'portrait personality should be present');
assert(maleNoon.portrait.meetingScene.length > 0, 'portrait meeting scene should be present');

let invalidDateRejected = false;
try {
  calcRedLine({
    gender: 'female',
    year: 2023,
    month: 2,
    day: 29,
    hour: 0,
  });
} catch {
  invalidDateRejected = true;
}
assert(invalidDateRejected, 'invalid Gregorian date should be rejected');

let invalidHourRejected = false;
try {
  calcRedLine({
    gender: 'male',
    year: 1990,
    month: 1,
    day: 1,
    hour: 12,
  });
} catch {
  invalidHourRejected = true;
}
assert(invalidHourRejected, 'branchIndex hour 12 should be rejected');

const prompt = buildRedPrompt({
  mode: 'yinyuan-red',
  input: {
    gender: 'female',
    year: 1995,
    month: 6,
    day: 15,
    hour: 0,
    relationship: 'single',
    focus: 'timing',
    question: '今年是否适合主动认识新朋友?',
  },
  result: femaleLateZi,
  question: '今年是否适合主动认识新朋友?',
});
assert(prompt.user.includes('出生: 1995年6月15日 子时'), 'prompt should render branch hour label');
assert(prompt.user.includes(`日主: ${femaleLateZi.bazi.dayMaster}(${femaleLateZi.bazi.dayMasterElement})`), 'prompt should include bazi day master');
assert(prompt.user.includes(`日支(配偶宫): ${femaleLateZi.bazi.dayZhi}`), 'prompt should include spouse palace');
assert(prompt.user.includes(`方位: ${femaleLateZi.taohua.direction}(${femaleLateZi.taohua.zhi})`), 'prompt should include peach blossom direction');
assert(prompt.system.includes('不承诺确定事件'), 'system prompt should prohibit deterministic relationship promises');
assert(prompt.system.includes('必遇正缘'), 'system prompt should explicitly prohibit must-meet claims');
assert(!prompt.user.includes('[object Object]'), 'yinyuan prompt must not serialize objects');
assert(!prompt.user.includes('undefined'), 'yinyuan prompt must not leak undefined');

console.log(JSON.stringify({
  ok: true,
  checks: {
    branchIndexHour: {
      femaleLateZi: {
        dayMaster: femaleLateZi.bazi.dayMaster,
        dayZhi: femaleLateZi.bazi.dayZhi,
        taohua: `${femaleLateZi.taohua.direction}/${femaleLateZi.taohua.zhi}`,
      },
      maleNoon: {
        yearZhi: maleNoon.bazi.yearZhi,
        taohua: `${maleNoon.taohua.direction}/${maleNoon.taohua.zhi}`,
      },
    },
    yearlyFortuneCount: femaleLateZi.yearlyFortune.length,
    invalidDateRejected,
    invalidHourRejected,
    promptReadable: true,
    antiPromiseGuard: true,
  },
}, null, 2));
