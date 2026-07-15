import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { getCorpusRoot, getCorpusSkill, getCorpusSkillsForModule } from './registry';
import { findStaticCorpusCitations } from './static-index';
import type { CorpusCitation, CorpusModule, CorpusRegistrySkill, CorpusSearchOptions } from './types';
import { getCorpusEvidenceMetadata, isCorpusCitationAllowedForModule } from './policy';

interface LoadedVolume {
  file: string;
  volume: string;
  lines: string[];
}

const DEFAULT_MAX_RESULTS = 5;
const DEFAULT_MAX_PER_SKILL = 2;
const DEFAULT_SNIPPET_CHARS = 200;
const loadedVolumes = new Map<string, LoadedVolume[]>();

// 简体 → 繁体 映射 (古籍 OCR 用繁体, mingli 显示用简体)
const SIMP_TO_TRAD: Record<string, string> = {
  '太阴': '太陰',
  '太阳': '太陽',
  '紫微': '紫微',  // 同
  '天府': '天府',  // 同
  '天机': '天機',
  '武曲': '武曲',  // 同
  '天同': '天同',  // 同
  '廉贞': '廉貞',
  '贪狼': '貪狼',
  '巨门': '巨門',
  '天相': '天相',  // 同
  '天梁': '天梁',  // 同
  '七杀': '七殺',
  '破军': '破軍',
  '文昌': '文昌',  // 同
  '文曲': '文曲',  // 同
  '左辅': '左輔',
  '右弼': '右弼',
  '天魁': '天魁',  // 同
  '天钺': '天鉞',
  '禄存': '祿存',
  '擎羊': '擎羊',  // 同
  '陀罗': '陀羅',
  '火星': '火星',  // 同
  '铃星': '鈴星',
  '化禄': '化祿',
  '化权': '化權',
  '化科': '化科',  // 同
  '化忌': '化忌',  // 同
  '命宫': '命宮',
  '身宫': '身宮',
  '财帛宫': '財帛宮',
  '官禄宫': '官祿宮',
  '夫妻宫': '夫妻宮',
  '疾厄宫': '疾厄宮',
  '福德宫': '福德宮',
  '迁移宫': '遷移宮',
  '交友宫': '交友宮',
  '兄弟宫': '兄弟宮',
  '子女宫': '子女宮',
  '田宅宫': '田宅宮',
  '父母宫': '父母宮',
};

function expandToTrad(queries: string[]): string[] {
  const expanded = new Set<string>();
  for (const q of queries) {
    expanded.add(q);
    if (SIMP_TO_TRAD[q]) expanded.add(SIMP_TO_TRAD[q]);
  }
  return Array.from(expanded);
}

function normalizeQueries(queries: string[]) {
  const seen = new Set<string>();
  return queries
    .map((query) => query.trim())
    .filter((query) => query.length >= 1)
    .filter((query) => {
      if (seen.has(query)) return false;
      seen.add(query);
      return true;
    })
    .slice(0, 16);
}

function truncateSnippet(line: string, query: string, maxChars: number) {
  const compact = line.replace(/\s+/g, ' ').trim();
  if (compact.length <= maxChars) return compact;

  const index = compact.indexOf(query);
  const start = index >= 0 ? Math.max(0, index - Math.floor(maxChars / 2)) : 0;
  const end = Math.min(compact.length, start + maxChars);
  const snippet = compact.slice(start, end);
  return `${start > 0 ? '...' : ''}${snippet}${end < compact.length ? '...' : ''}`;
}

function inferVolumeName(file: string) {
  return path.basename(file, path.extname(file)).replace(/^\d+[-_]/, '');
}

function readReferenceFile(file: string): LoadedVolume | null {
  try {
    return {
      file,
      volume: inferVolumeName(file),
      lines: fs.readFileSync(file, 'utf8').split(/\r?\n/),
    };
  } catch (error) {
    console.warn('[corpus] reference unavailable:', file, error instanceof Error ? error.message : error);
    return null;
  }
}

function listTextFiles(dir: string): string[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listTextFiles(full);
      return entry.isFile() && entry.name.endsWith('.txt') ? [full] : [];
    });
  } catch {
    return [];
  }
}

function loadVolumesForSkill(skill: CorpusRegistrySkill) {
  const root = getCorpusRoot();
  if (!root) return [];

  const cacheKey = `${root}:${skill.id}`;
  const cached = loadedVolumes.get(cacheKey);
  if (cached) return cached;

  const skillRoot = path.join(root, skill.id);
  const referencesRoot = skill.referencesPath
    ? path.join(root, skill.referencesPath)
    : path.join(skillRoot, 'references');
  const referenceFiles = skill.references?.length
    ? skill.references
      .map((reference) => path.join(skillRoot, reference))
      .filter((file) => file.endsWith('.txt'))
    : listTextFiles(referencesRoot);

  const volumes = referenceFiles
    .map(readReferenceFile)
    .filter((volume): volume is LoadedVolume => Boolean(volume));

  loadedVolumes.set(cacheKey, volumes);
  return volumes;
}

function searchSkill(
  skill: CorpusRegistrySkill,
  queries: string[],
  options: { maxPerSkill: number; snippetChars: number; module?: CorpusModule }
) {
  // 简体 query 扩展为简+繁两套, 让繁体本也能命中
  const expandedQueries = expandToTrad(queries);

  // 先按 query 分桶: 每个 query 在该 skill 内保留 best hit (按 priority/line 排序)
  // 这样保证多 query 时不会被一个高频词占满 maxPerSkill 配额
  // 桶 key 用原始 (简体) query, 简体繁体命中合并到同一桶
  const simpQueries = new Set(queries);
  const seen = new Set<string>();
  const perQueryHits = new Map<string, CorpusCitation>();

  for (const volume of loadVolumesForSkill(skill)) {
    if (options.module && !isCorpusCitationAllowedForModule(options.module, skill.id, volume.file)) continue;
    for (let index = 0; index < volume.lines.length; index += 1) {
      const line = volume.lines[index];
      // 跳过明显元数据 (PDF 页码标记/版权/纯章节编号)
      if (/^===PAGE-?\d+===?\s*$/.test(line.trim())) continue;
      if (/^\s*\(?(Copyright|J562|523\.5)/i.test(line)) continue;
      if (/^\s*\d+\s*$/.test(line.trim())) continue;  // 纯数字行 (页码)
      if (/^\s*[一二三四五六七八九十]+\s*[、.]?\s*$/.test(line.trim())) continue;

      // 优先匹配更长的 query (复合词 > 单字), 保证 "太阴化科" 优先于 "太阴"
      const matchedQuery = expandedQueries
        .slice()
        .sort((a, b) => b.length - a.length)
        .find((item) => line.includes(item));
      if (!matchedQuery) continue;

      // 跳过纯目录/索引行 (短行 + 标点稀少 + 含"卷"/"目录"等)
      const compact = line.replace(/\s+/g, '').trim();
      if (compact.length < 20 && (compact.includes('目录') || /第.+[章节卷]/.test(compact))) continue;

      // 跳过内容稀薄行 (汉字 < 18, 道家短语密布通常 18+ 字 + 含标点)
      // 比早期 25 阈值略宽松, 让道藏类短行能命中
      const hanCount = (line.match(/[\u4e00-\u9fff]/g) || []).length;
      if (hanCount < 18) continue;

      // 跳过疑似目录/索引行 (18-30 字 + 无标点 = 多个星名紧密罗列的目录)
      // 古文断语通常 30+ 字 + 有逗号句号, 不会落入这个区间
      if (hanCount < 30) {
        // 标点集包含:
        // - 常用中文标点: ，。！？；：、
        // - 英文标点: ,.!?;:
        // - 单/双引号 (含弯引号 U+2018/U+2019): "''" ""
        // - 破折号/省略号: — …
        // - 方括号: 《》（）
        // - 间隔符: · (古籍章节标识)
        // - 全角空格
        const punctuationCount = (line.match(/[，。！？；：、,.!?;:""''‘’—…《》（）()·　]/g) || []).length;
        if (punctuationCount < 1) continue;
      }

      // 桶 key 用简体 query (保留 mingli 显示用的语义)
      const bucketKey = simpQueries.has(matchedQuery) ? matchedQuery : (SIMP_TO_TRAD[matchedQuery] || matchedQuery);

      const snippet = truncateSnippet(line, matchedQuery, options.snippetChars);
      const key = `${skill.id}:${volume.file}:${index}:${snippet}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const citation: CorpusCitation = {
        skillId: skill.id,
        sourceName: skill.displayName || skill.name || skill.id,
        usageClass: skill.usageClass || skill.usage_class || 'mixed',
        priority: skill.priority || 0,
        volume: volume.volume,
        file: path.relative(getCorpusRoot() || '', volume.file),
        line: index + 1,
        query: bucketKey,
        snippet,
        ...getCorpusEvidenceMetadata(skill.id, volume.file),
      };

      // 每个 query 桶只保留 line 最小的一条 (古籍靠前 = 早期章节)
      const existing = perQueryHits.get(bucketKey);
      if (!existing || index + 1 < existing.line) {
        perQueryHits.set(bucketKey, citation);
      }
    }
  }

  // 把每个 query 的 best hit 收集起来, 按 priority desc + line asc 排序
  // 然后取 maxPerSkill 条
  const sortedHits = Array.from(perQueryHits.values()).sort(
    (a, b) => b.priority - a.priority || a.line - b.line
  );
  return sortedHits.slice(0, options.maxPerSkill);
}

export async function findCorpusCitations(options: CorpusSearchOptions): Promise<CorpusCitation[]> {
  const queries = normalizeQueries(options.queries);
  if (!queries.length) return [];

  const maxResults = options.maxResults ?? DEFAULT_MAX_RESULTS;
  const maxPerSkill = options.maxPerSkill ?? DEFAULT_MAX_PER_SKILL;
  const snippetChars = options.snippetChars ?? DEFAULT_SNIPPET_CHARS;
  const skills = getCorpusSkillsForModule(options.module);
  if (!skills.length) return findStaticCorpusCitations({ ...options, queries });

  const hits: CorpusCitation[] = [];
  for (const skill of skills) {
    hits.push(...searchSkill(skill, queries, { maxPerSkill, snippetChars, module: options.module }));
    if (hits.length >= maxResults) break;
  }

  const externalHits = hits
    .filter((citation) => isCorpusCitationAllowedForModule(options.module, citation.skillId, citation.file))
    .sort((a, b) => b.priority - a.priority || a.line - b.line)
    .slice(0, maxResults);
  return externalHits.length ? externalHits : findStaticCorpusCitations({ ...options, queries });
}

export async function findCorpusCitationsInSkill(
  skillId: string,
  queries: string[],
  options: { maxResults?: number; snippetChars?: number } = {}
): Promise<CorpusCitation[]> {
  const skill = getCorpusSkill(skillId);
  const normalized = normalizeQueries(queries);
  if (!skill || !normalized.length) return [];

  return searchSkill(skill, normalized, {
    maxPerSkill: options.maxResults ?? DEFAULT_MAX_RESULTS,
    snippetChars: options.snippetChars ?? DEFAULT_SNIPPET_CHARS,
  });
}
