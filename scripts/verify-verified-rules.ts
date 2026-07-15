import {
  VERIFIED_CANG_GAN,
  VERIFIED_RULE_REGISTRY,
  VERIFIED_SHISHEN,
  VERIFIED_SIHUA_MAINSTREAM_V1,
  VERIFIED_ZHI_RELATIONS,
} from '../src/lib/rules/verified';
import {
  DIZHI,
  TIANGAN,
  ZHI_CANG_GAN,
  getShiShen,
  type Dizhi,
} from '../src/lib/ziwei-skill/calculator/bazi-enrich/tables';
import { SHISHEN_MAP } from '../src/lib/ziwei-skill/calculator/yiqi-core/ganzhi';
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
  assert(!rule.sourceIds.some((id) => ['SRC-040', 'SRC-100', 'SRC-120'].includes(id)), `${rule.ruleId} uses forbidden cross-module source`);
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
    cangGan: DIZHI.length,
    relationPairs: VERIFIED_ZHI_RELATIONS.liuhe.length + VERIFIED_ZHI_RELATIONS.liuchong.length + VERIFIED_ZHI_RELATIONS.liuhai.length,
    sanhe: VERIFIED_ZHI_RELATIONS.sanhe.length,
    sihua: TIANGAN.length,
  },
}, null, 2));
