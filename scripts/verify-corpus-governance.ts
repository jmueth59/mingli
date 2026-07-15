import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const yaml = require('js-yaml') as { load(source: string): unknown };

const DEFAULT_AUDIT_ROOT = '.codex/audits/corpus-governance-2026-07-15';
const auditRoot = resolve(process.cwd(), process.argv[2] ?? DEFAULT_AUDIT_ROOT);

type Finding = {
  code: string;
  file: string;
  message: string;
};

type TsvData = {
  header: string[];
  rows: Array<Record<string, string> & { __line: string }>;
};

const errors: Finding[] = [];

function addError(code: string, file: string, message: string) {
  errors.push({ code, file, message });
}

function read(relativePath: string): string {
  try {
    return readFileSync(resolve(auditRoot, relativePath), 'utf8');
  } catch (error) {
    addError('FILE_MISSING', relativePath, error instanceof Error ? error.message : String(error));
    return '';
  }
}

function parseTsv(relativePath: string, requiredColumns: string[]): TsvData {
  const source = read(relativePath).replace(/\r/g, '');
  const lines = source.split('\n').filter((line, index, all) => line.length > 0 || index < all.length - 1);
  const header = (lines[0] ?? '').split('\t');

  for (const column of requiredColumns) {
    if (!header.includes(column)) {
      addError('TSV_HEADER', relativePath, `缺少列 ${column}`);
    }
  }

  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split('\t');
    const lineNumber = index + 2;
    if (cells.length !== header.length) {
      addError('TSV_WIDTH', relativePath, `第 ${lineNumber} 行应为 ${header.length} 列，实际 ${cells.length} 列`);
    }
    const row = Object.fromEntries(header.map((column, cellIndex) => [column, cells[cellIndex] ?? ''])) as Record<string, string>;
    return Object.assign(row, { __line: String(lineNumber) });
  });

  return { header, rows };
}

function validateUnique(rows: Array<Record<string, string>>, field: string, file: string) {
  const seen = new Map<string, string>();
  for (const row of rows) {
    const value = row[field];
    if (!value) {
      addError('ID_MISSING', file, `第 ${row.__line} 行缺少 ${field}`);
      continue;
    }
    const prior = seen.get(value);
    if (prior) {
      addError('ID_DUPLICATE', file, `${field}=${value} 同时出现在第 ${prior}、${row.__line} 行`);
    } else {
      seen.set(value, row.__line);
    }
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function extractConflictIds(value: unknown): string[] {
  return JSON.stringify(value).match(/CONFLICT-\d+/g) ?? [];
}

function extractSourceIds(value: string): string[] {
  return value.match(/SRC-[A-Z0-9-]+/g) ?? [];
}

function compareSummaryCount(
  summary: string,
  pattern: RegExp,
  actual: number,
  label: string,
  code = 'SUMMARY_COUNT'
) {
  const match = summary.match(pattern);
  if (!match) {
    addError('SUMMARY_FORMAT', '09-final-summary.md', `无法解析 ${label} 汇总数量`);
    return;
  }
  const claimed = Number(match[1]);
  if (claimed !== actual) {
    addError(code, '09-final-summary.md', `${label} 汇总为 ${claimed}，实际解析为 ${actual}`);
  }
}

const requiredFiles = [
  '00-status.md',
  '01-corpus-inventory.tsv',
  '02-source-register.tsv',
  '03-module-routing.tsv',
  '04-duplicate-and-ocr-findings.tsv',
  '05-conflict-register.tsv',
  '06-terminology-glossary.tsv',
  '07-rule-card-drafts.yaml',
  '08-golden-case-candidates.jsonl',
  '09-final-summary.md',
  'evidence/command-log.txt',
  'evidence/file-counts.txt',
  'evidence/unresolved-questions.md',
];
for (const file of requiredFiles) read(file);

const inventory = parseTsv('01-corpus-inventory.tsv', ['skill_id', 'skill_path', 'reference_file_count']);
const sources = parseTsv('02-source-register.tsv', ['source_id', 'skill_id', 'grade', 'allowed_use', 'local_path']);
const routing = parseTsv('03-module-routing.tsv', ['skill_id', 'allowed_usage', 'forbidden_usage', 'reason']);
const findings = parseTsv('04-duplicate-and-ocr-findings.tsv', ['finding_id', 'skill_id', 'severity']);
const conflicts = parseTsv('05-conflict-register.tsv', ['conflict_id', 'module', 'source_ids_a', 'source_ids_b', 'status', 'notes']);
const glossary = parseTsv('06-terminology-glossary.tsv', ['term_id', 'module', 'source_ids']);

validateUnique(inventory.rows, 'skill_id', '01-corpus-inventory.tsv');
validateUnique(sources.rows, 'source_id', '02-source-register.tsv');
validateUnique(routing.rows, 'skill_id', '03-module-routing.tsv');
validateUnique(findings.rows, 'finding_id', '04-duplicate-and-ocr-findings.tsv');
validateUnique(conflicts.rows, 'conflict_id', '05-conflict-register.tsv');
validateUnique(glossary.rows, 'term_id', '06-terminology-glossary.tsv');

const allowedGrades = new Set(['S0', 'S1', 'S2', 'S3', 'S4']);
for (const source of sources.rows) {
  if (!allowedGrades.has(source.grade)) {
    addError('SOURCE_GRADE', '02-source-register.tsv', `第 ${source.__line} 行 grade=${source.grade || '(空)'} 不是 S0-S4 单值`);
  }
  if (!source.local_path) {
    addError('SOURCE_PATH', '02-source-register.tsv', `第 ${source.__line} 行 source_id=${source.source_id} 缺少 local_path`);
  }
  if (/SRC-\d+-SRC-\d+/.test(source.source_id)) {
    addError('SOURCE_COMPOUND_ID', '02-source-register.tsv', `第 ${source.__line} 行使用复合 source_id=${source.source_id}`);
  }
}

const inventoryIds = new Set(inventory.rows.map((row) => row.skill_id));
for (const source of sources.rows) {
  if (source.skill_id !== 'all' && !inventoryIds.has(source.skill_id)) {
    addError('SOURCE_SKILL_REF', '02-source-register.tsv', `source_id=${source.source_id} 引用了不存在的 skill_id=${source.skill_id}`);
  }
}

const sourceById = new Map(sources.rows.map((row) => [row.source_id, row]));
const conflictIds = new Set(conflicts.rows.map((row) => row.conflict_id));
const routingBySkill = new Map(routing.rows.map((row) => [row.skill_id, row]));

const allowedConflictStatuses = new Set([
  'confirmed_consensus',
  'school_difference',
  'edition_conflict',
  'insufficient_evidence',
]);
const conflictStatusCounts = new Map<string, number>();
for (const conflict of conflicts.rows) {
  if (!allowedConflictStatuses.has(conflict.status)) {
    addError('CONFLICT_STATUS', '05-conflict-register.tsv', `第 ${conflict.__line} 行 status=${conflict.status || '(空)'} 非法`);
  } else {
    conflictStatusCounts.set(conflict.status, (conflictStatusCounts.get(conflict.status) ?? 0) + 1);
  }

  for (const field of ['source_ids_a', 'source_ids_b']) {
    const raw = conflict[field];
    const refs = extractSourceIds(raw);
    if (raw && refs.length === 0 && !/(未|待|无|不适用)/.test(raw)) {
      addError('CONFLICT_SOURCE_FIELD', '05-conflict-register.tsv', `第 ${conflict.__line} 行 ${field}=${raw} 不是来源 ID 或缺证标记`);
    }
    for (const sourceId of refs) {
      if (!sourceById.has(sourceId)) {
        addError('CONFLICT_SOURCE_REF', '05-conflict-register.tsv', `第 ${conflict.__line} 行 ${field} 引用了不存在的 ${sourceId}`);
      }
    }
  }
}

for (const term of glossary.rows) {
  for (const sourceId of extractSourceIds(term.source_ids)) {
    if (!sourceById.has(sourceId)) {
      addError('GLOSSARY_SOURCE_REF', '06-terminology-glossary.tsv', `第 ${term.__line} 行引用了不存在的 ${sourceId}`);
    }
  }
}

const rulesSource = read('07-rule-card-drafts.yaml');
let rules: Record<string, unknown>[] = [];
try {
  const parsed = yaml.load(rulesSource);
  if (!Array.isArray(parsed)) {
    addError('RULE_YAML_ROOT', '07-rule-card-drafts.yaml', 'YAML 根节点必须是数组');
  } else {
    rules = parsed.map((item, index) => {
      const record = asRecord(item);
      if (!record) {
        addError('RULE_YAML_ITEM', '07-rule-card-drafts.yaml', `第 ${index + 1} 个规则不是对象`);
        return {};
      }
      return record;
    });
  }
} catch (error) {
  addError('RULE_YAML_PARSE', '07-rule-card-drafts.yaml', error instanceof Error ? error.message : String(error));
}

const ruleIds = new Set<string>();
const tierCounts = new Map<string, number>();
for (const [index, rule] of rules.entries()) {
  const locator = `规则 #${index + 1}`;
  const ruleId = typeof rule.rule_id === 'string' ? rule.rule_id : '';
  if (!ruleId) {
    addError('RULE_ID', '07-rule-card-drafts.yaml', `${locator} 缺少 rule_id`);
  } else if (ruleIds.has(ruleId)) {
    addError('RULE_ID_DUPLICATE', '07-rule-card-drafts.yaml', `重复 rule_id=${ruleId}`);
  } else {
    ruleIds.add(ruleId);
  }

  for (const field of ['module', 'topic', 'tier', 'conditions', 'output', 'source_ids', 'confidence', 'status']) {
    if (rule[field] === undefined || rule[field] === null || rule[field] === '') {
      addError('RULE_FIELD', '07-rule-card-drafts.yaml', `${ruleId || locator} 缺少 ${field}`);
    }
  }

  const tier = typeof rule.tier === 'string' ? rule.tier : '';
  if (!['A', 'B', 'C'].includes(tier)) {
    addError('RULE_TIER', '07-rule-card-drafts.yaml', `${ruleId || locator} tier=${tier || '(空)'} 非法`);
  } else {
    tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + 1);
  }

  if (rule.status !== 'draft') {
    addError('RULE_STATUS', '07-rule-card-drafts.yaml', `${ruleId || locator} status 必须保持 draft，实际为 ${String(rule.status)}`);
  }
  if (!['high', 'medium', 'low'].includes(String(rule.confidence))) {
    addError('RULE_CONFIDENCE', '07-rule-card-drafts.yaml', `${ruleId || locator} confidence=${String(rule.confidence)} 非法`);
  }

  const sourceIds = Array.isArray(rule.source_ids) ? rule.source_ids.filter((item): item is string => typeof item === 'string') : [];
  if (sourceIds.length === 0) {
    addError('RULE_SOURCE_EMPTY', '07-rule-card-drafts.yaml', `${ruleId || locator} 没有 source_ids`);
  }
  for (const sourceId of sourceIds) {
    const source = sourceById.get(sourceId);
    if (!source) {
      addError('RULE_SOURCE_REF', '07-rule-card-drafts.yaml', `${ruleId || locator} 引用了不存在的 ${sourceId}`);
      continue;
    }

    const ruleModule = typeof rule.module === 'string' ? rule.module : '';
    if (ruleModule !== 'cross' && source.skill_id !== 'all') {
      const route = routingBySkill.get(source.skill_id);
      if (!route) {
        addError('RULE_ROUTE_MISSING', '07-rule-card-drafts.yaml', `${ruleId || locator} 的来源 ${sourceId} 没有模块路由`);
      } else if (route[ruleModule] === 'not_applicable' || !route[ruleModule]) {
        addError('RULE_ROUTE_VIOLATION', '07-rule-card-drafts.yaml', `${ruleId || locator} 的 ${ruleModule} 规则越权引用 ${sourceId}/${source.skill_id}`);
      }
    }
  }

  for (const conflictId of extractConflictIds(rule)) {
    if (!conflictIds.has(conflictId)) {
      addError('RULE_CONFLICT_REF', '07-rule-card-drafts.yaml', `${ruleId || locator} 引用了不存在的 ${conflictId}`);
    }
  }
}

const goldenSource = read('08-golden-case-candidates.jsonl').replace(/\r/g, '').trim();
const goldenCases: Record<string, unknown>[] = [];
if (goldenSource) {
  for (const [index, line] of goldenSource.split('\n').entries()) {
    try {
      const record = asRecord(JSON.parse(line));
      if (!record) throw new Error('JSON 行不是对象');
      goldenCases.push(record);
    } catch (error) {
      addError('GOLD_JSON_PARSE', '08-golden-case-candidates.jsonl', `第 ${index + 1} 行：${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

const caseIds = new Set<string>();
for (const [index, candidate] of goldenCases.entries()) {
  const caseId = typeof candidate.case_id === 'string'
    ? candidate.case_id
    : typeof candidate.candidate_id === 'string'
      ? candidate.candidate_id
      : '';
  if (!caseId) {
    addError('GOLD_ID', '08-golden-case-candidates.jsonl', `第 ${index + 1} 行缺少 case_id/candidate_id`);
  } else if (caseIds.has(caseId)) {
    addError('GOLD_ID_DUPLICATE', '08-golden-case-candidates.jsonl', `重复案例 ID=${caseId}`);
  } else {
    caseIds.add(caseId);
  }

  if (candidate.usable_as_gold !== false) {
    addError('GOLD_PROMOTION', '08-golden-case-candidates.jsonl', `${caseId || `第 ${index + 1} 行`} 在独立交叉验证前必须保持 usable_as_gold=false`);
  }

  const sourceIds = Array.isArray(candidate.source_ids)
    ? candidate.source_ids.filter((item): item is string => typeof item === 'string')
    : [];
  for (const sourceId of sourceIds) {
    if (!sourceById.has(sourceId)) {
      addError('GOLD_SOURCE_REF', '08-golden-case-candidates.jsonl', `${caseId || `第 ${index + 1} 行`} 引用了不存在的 ${sourceId}`);
    }
  }
}

const summary = read('09-final-summary.md');
compareSummaryCount(summary, /(\d+)\s*条规则卡（07-rule-card-drafts\.yaml/, rules.length, '规则卡');
compareSummaryCount(summary, /source-register\.tsv \((\d+) sources/, sources.rows.length, '来源');
compareSummaryCount(summary, /(\d+)\s*个金标准候选（08-golden-case-candidates\.jsonl/, goldenCases.length, '金标准候选');
for (const tier of ['A', 'B', 'C']) {
  compareSummaryCount(summary, new RegExp(`Tier ${tier}[^:：]*[:：]\\s*(\\d+)\\s*条`), tierCounts.get(tier) ?? 0, `Tier ${tier}`);
}
for (const status of allowedConflictStatuses) {
  compareSummaryCount(summary, new RegExp(`\\|\\s*${status}\\s*\\|\\s*(\\d+)\\s*\\|`), conflictStatusCounts.get(status) ?? 0, `冲突状态 ${status}`);
}

const result = {
  ok: errors.length === 0,
  auditRoot,
  parsed: {
    skills: inventory.rows.length,
    sources: sources.rows.length,
    routes: routing.rows.length,
    conflicts: conflicts.rows.length,
    conflictStatusCounts: Object.fromEntries(conflictStatusCounts),
    rules: rules.length,
    tierCounts: Object.fromEntries(tierCounts),
    goldenCases: goldenCases.length,
  },
  errors,
};

console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exitCode = 1;
