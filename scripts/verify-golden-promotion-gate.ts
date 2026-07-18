import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_CANDIDATES_PATH = '.codex/audits/corpus-governance-2026-07-15/08-golden-case-candidates.jsonl';
const candidatesPath = path.resolve(process.env.GOLDEN_CANDIDATES_PATH || DEFAULT_CANDIDATES_PATH);

type JsonRecord = Record<string, unknown>;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function nonEmptyRecord(value: unknown): value is JsonRecord {
  const record = asRecord(value);
  return Boolean(record && Object.keys(record).length > 0);
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

assert(fs.existsSync(candidatesPath), `golden candidate file does not exist: ${candidatesPath}`);

const lines = fs.readFileSync(candidatesPath, 'utf8')
  .replace(/\r/g, '')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean);

assert(lines.length > 0, 'golden candidate file must contain at least one candidate');

const ids = new Set<string>();
let promotedCount = 0;

for (const [index, line] of lines.entries()) {
  let candidate: JsonRecord;
  try {
    const parsed = asRecord(JSON.parse(line));
    assert(parsed, 'JSON value must be an object');
    candidate = parsed;
  } catch (error) {
    throw new Error(`candidate line ${index + 1} is invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }

  const candidateId = candidate.candidate_id;
  assert(nonEmptyString(candidateId), `candidate line ${index + 1} is missing candidate_id`);
  assert(!ids.has(candidateId), `duplicate candidate_id: ${candidateId}`);
  ids.add(candidateId);

  assert(nonEmptyString(candidate.module), `${candidateId} is missing module`);
  assert(Array.isArray(candidate.source_ids) && candidate.source_ids.length > 0, `${candidateId} must list source_ids`);
  assert(
    candidate.source_ids.every((sourceId) => nonEmptyString(sourceId) && !sourceId.includes('-SRC-')),
    `${candidateId} must use singular source IDs`
  );
  assert(typeof candidate.usable_as_gold === 'boolean', `${candidateId} must declare usable_as_gold`);

  if (!candidate.usable_as_gold) continue;
  promotedCount += 1;

  assert(nonEmptyRecord(candidate.input), `${candidateId} promotion requires reproducible input`);
  assert(nonEmptyRecord(candidate.calculation_convention), `${candidateId} promotion requires calculation_convention`);
  assert(nonEmptyRecord(candidate.expected), `${candidateId} promotion requires deterministic expected facts`);
  assert(
    Array.isArray(candidate.deterministic_fields_available) && candidate.deterministic_fields_available.length > 0,
    `${candidateId} promotion requires deterministic_fields_available`
  );
  assert(nonEmptyString(candidate.reviewed_by), `${candidateId} promotion requires reviewed_by`);
  assert(
    nonEmptyString(candidate.reviewed_at) && !Number.isNaN(Date.parse(candidate.reviewed_at)),
    `${candidateId} promotion requires a valid reviewed_at timestamp`
  );

  const independentSources = candidate.independent_sources;
  assert(
    Array.isArray(independentSources) && independentSources.length >= 2,
    `${candidateId} promotion requires at least two independent sources`
  );
  const independentSourceIds = new Set<string>();
  for (const [sourceIndex, sourceValue] of independentSources.entries()) {
    const source = asRecord(sourceValue);
    assert(source, `${candidateId} independent source ${sourceIndex + 1} must be an object`);
    assert(nonEmptyString(source.source_id), `${candidateId} independent source ${sourceIndex + 1} requires source_id`);
    assert(nonEmptyString(source.location), `${candidateId} independent source ${sourceIndex + 1} requires location`);
    assert(nonEmptyString(source.verified_by), `${candidateId} independent source ${sourceIndex + 1} requires verified_by`);
    independentSourceIds.add(source.source_id);
  }
  assert(independentSourceIds.size >= 2, `${candidateId} independent sources must use distinct source IDs`);
}

console.log(JSON.stringify({
  ok: true,
  candidatesPath,
  candidateCount: lines.length,
  promotedCount,
  policy: promotedCount === 0
    ? 'no candidate is approved as a production golden case'
    : 'all promoted cases include reproducible inputs, deterministic expectations, conventions, and independent review',
}, null, 2));
