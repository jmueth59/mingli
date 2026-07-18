import {
  VERIFIED_CANG_GAN,
  VERIFIED_RULE_REGISTRY,
  VERIFIED_SHISHEN,
  VERIFIED_SIHUA_MAINSTREAM_V1,
  VERIFIED_ZHI_RELATIONS,
} from '../src/lib/rules/verified';
import {
  DIZHI,
  GAN_WUXING,
  GAN_YINYANG,
  TIANGAN,
  ZHI_WUXING,
  ZHI_CANG_GAN,
  getShiShen,
  shengKe,
  type Dizhi,
  type WuXing,
} from '../src/lib/ziwei-skill/calculator/bazi-enrich/tables';
import {
  DIZHI_WUXING,
  SHISHEN_MAP,
  TIANGAN_WUXING,
} from '../src/lib/ziwei-skill/calculator/yiqi-core/ganzhi';
import { detectZhiRelations } from '../src/lib/ziwei-skill/calculator/bazi-enrich/zhi-relations';
import { getSiHuaByGan } from '../src/lib/ziwei-skill/calculator/yiqi-core/sihua';
import { SI_HUA_TABLE } from '../src/lib/ziwei/constants';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const ruleIds = new Set<string>();
for (const rule of VERIFIED_RULE_REGISTRY) {
  assert(!ruleIds.has(rule.ruleId), `duplicate verified rule id: ${rule.ruleId}`);
  ruleIds.add(rule.ruleId);
  assert(rule.status === 'runtime_allowed', `${rule.ruleId} must be runtime_allowed`);
  assert(/^\d+\.\d+\.\d+$/.test(rule.version), `${rule.ruleId} has invalid version`);
  assert(rule.sourceIds.length > 0, `${rule.ruleId} must have sources`);
  assert(rule.sourceIds.every((id) => !/-SRC-/.test(id)), `${rule.ruleId} uses a compound source ID`);
  assert(!rule.sourceIds.some((id) => ['SRC-040', 'SRC-100', 'SRC-120'].includes(id)), `${rule.ruleId} uses forbidden cross-module source`);
  assert(rule.conditions.inputFields.length > 0, `${rule.ruleId} must define input fields`);
  assert(rule.conditions.arity.every((arity) => Number.isInteger(arity) && arity > 0), `${rule.ruleId} has invalid input arity`);
  assert(rule.output.kind === 'lookup' && rule.output.implementation.length > 0, `${rule.ruleId} must define a lookup output`);
}

const expectedGanWuXing = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
} as const;
const expectedGanYinYang = {
  甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳',
  己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴',
} as const;
const expectedZhiWuXing = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
} as const;

for (const gan of TIANGAN) {
  assert(GAN_WUXING[gan] === expectedGanWuXing[gan], `GAN_WUXING mismatch: ${gan}`);
  assert(TIANGAN_WUXING[gan] === expectedGanWuXing[gan], `TIANGAN_WUXING mismatch: ${gan}`);
  assert(GAN_YINYANG[gan] === expectedGanYinYang[gan], `GAN_YINYANG mismatch: ${gan}`);
}
for (const zhi of DIZHI) {
  assert(ZHI_WUXING[zhi] === expectedZhiWuXing[zhi], `ZHI_WUXING mismatch: ${zhi}`);
  assert(DIZHI_WUXING[zhi] === expectedZhiWuXing[zhi], `DIZHI_WUXING mismatch: ${zhi}`);
}

const wuXing: WuXing[] = ['木', '火', '土', '金', '水'];
const generating = new Set(['木火', '火土', '土金', '金水', '水木']);
const controlling = new Set(['木土', '火金', '土水', '金木', '水火']);
for (const source of wuXing) {
  for (const target of wuXing) {
    const expected = source === target
      ? '同'
      : generating.has(`${source}${target}`)
        ? '生'
        : controlling.has(`${source}${target}`)
          ? '克'
          : generating.has(`${target}${source}`)
            ? '被生'
            : '被克';
    assert(shengKe(source, target) === expected, `shengKe mismatch: ${source}->${target}`);
  }
}

let shiShenChecks = 0;
for (const dayMaster of TIANGAN) {
  for (const target of TIANGAN) {
    const expected = VERIFIED_SHISHEN[dayMaster][target];
    assert(getShiShen(dayMaster, target) === expected, `getShiShen mismatch: ${dayMaster}/${target}`);
    assert(SHISHEN_MAP[dayMaster][target] === expected, `SHISHEN_MAP mismatch: ${dayMaster}/${target}`);
    shiShenChecks += 1;
  }
}

for (const branch of DIZHI) {
  const actual = ZHI_CANG_GAN[branch].map((item) => item.gan);
  const expected = [...VERIFIED_CANG_GAN[branch]];
  assert(JSON.stringify(actual) === JSON.stringify(expected), `hidden stems mismatch: ${branch}`);
}

function hasPairRelation(type: '六合' | '六冲' | '六害', pair: readonly [string, string]) {
  const relations = detectZhiRelations({ 年: pair[0] as Dizhi, 月: pair[1] as Dizhi, 日: '辰', 时: '酉' });
  return relations.some((item) => item.type === type && pair.every((branch) => item.zhi.includes(branch as Dizhi)));
}

for (const pair of VERIFIED_ZHI_RELATIONS.liuhe) assert(hasPairRelation('六合', pair), `missing 六合: ${pair.join('')}`);
for (const pair of VERIFIED_ZHI_RELATIONS.liuchong) assert(hasPairRelation('六冲', pair), `missing 六冲: ${pair.join('')}`);
for (const pair of VERIFIED_ZHI_RELATIONS.liuhai) assert(hasPairRelation('六害', pair), `missing 六害: ${pair.join('')}`);
for (const group of VERIFIED_ZHI_RELATIONS.sanhe) {
  const [year, month, day] = group.branches;
  const relations = detectZhiRelations({ 年: year, 月: month, 日: day, 时: '酉' });
  assert(
    relations.some((item) => item.type === '三合' && item.detail === `三合${group.element}局`),
    `missing 三合${group.element}局`
  );
}

for (let index = 0; index < TIANGAN.length; index += 1) {
  const gan = TIANGAN[index];
  const expected = VERIFIED_SIHUA_MAINSTREAM_V1[gan];
  assert(JSON.stringify(getSiHuaByGan(gan)) === JSON.stringify(expected), `yiqi sihua mismatch: ${gan}`);
  assert(
    JSON.stringify(SI_HUA_TABLE[index]) === JSON.stringify([expected.lu, expected.quan, expected.ke, expected.ji]),
    `iztro sihua mismatch: ${gan}`
  );
}

console.log(JSON.stringify({
  ok: true,
  rules: VERIFIED_RULE_REGISTRY.length,
  checks: {
    shiShen: shiShenChecks,
    ganWuXing: TIANGAN.length,
    ganYinYang: TIANGAN.length,
    zhiWuXing: DIZHI.length,
    wuXingRelations: wuXing.length * wuXing.length,
    cangGan: DIZHI.length,
    relationPairs: VERIFIED_ZHI_RELATIONS.liuhe.length + VERIFIED_ZHI_RELATIONS.liuchong.length + VERIFIED_ZHI_RELATIONS.liuhai.length,
    sanhe: VERIFIED_ZHI_RELATIONS.sanhe.length,
    sihua: TIANGAN.length,
  },
}, null, 2));
