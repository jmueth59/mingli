import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const serverOnlyPath = require.resolve('server-only');
require.cache[serverOnlyPath] = {
  id: serverOnlyPath,
  filename: serverOnlyPath,
  loaded: true,
  exports: {},
  children: [],
  paths: [],
} as unknown as NodeJS.Module;

const DEFAULT_CORPUS_ROOT = path.join(os.homedir(), '.hermes/profiles/gui/skills');
const OUT_FILE = path.join(process.cwd(), 'src/lib/corpus/static-citation-index.json');
const HEXAGRAMS_FILE = path.join(process.cwd(), 'src/lib/zhouyi/hexagrams-enriched.json');

const HEXAGRAM_TERMS = [
  '绝处逢生',
  '回头克',
  '回头生',
  '用神',
  '世应',
  '动爻',
  '变卦',
  '空亡',
  '伏神',
  '飞神',
  '六冲',
  '六合',
  '官鬼',
  '妻财',
  '父母',
  '兄弟',
  '子孙',
  '财爻',
  '官爻',
  '天行健',
  '厚德载物',
];

const BAZI_TERMS = [
  '用神',
  '喜神',
  '忌神',
  '日主',
  '身旺',
  '身弱',
  '格局',
  '财官',
  '官杀',
  '印星',
  '食伤',
  '比劫',
  '十神',
  '大运',
  '流年',
  '通关',
  '调候',
  '甲木',
  '乙木',
  '丙火',
  '丁火',
  '戊土',
  '己土',
  '庚金',
  '辛金',
  '壬水',
  '癸水',
];

const ZIWEI_TERMS = [
  '命宫',
  '身宫',
  '紫微',
  '天府',
  '天机',
  '太阳',
  '武曲',
  '天同',
  '廉贞',
  '太阴',
  '贪狼',
  '巨门',
  '天相',
  '天梁',
  '七杀',
  '破军',
  '禄存',
  '左辅',
  '右弼',
  '文昌',
  '文曲',
  '擎羊',
  '陀罗',
  '火星',
  '铃星',
  '化禄',
  '化权',
  '化科',
  '化忌',
  '三方四正',
  '财帛宫',
  '官禄宫',
  '夫妻宫',
  '疾厄宫',
  '福德宫',
  '迁移宫',
];

interface HexagramEntry {
  name: string;
  fullName?: string;
  guaci?: string;
  yaos?: { text?: string }[];
}

function pushUnique(values: string[], value: string | null | undefined) {
  const trimmed = value?.trim();
  if (!trimmed || values.includes(trimmed)) return;
  values.push(trimmed);
}

function firstHanRun(text: string | undefined) {
  return text?.match(/[\u3400-\u9fff]{2,8}/)?.[0] || null;
}

function buildHexagramQueries() {
  const entries = JSON.parse(fs.readFileSync(HEXAGRAMS_FILE, 'utf8')) as HexagramEntry[];
  const queries: string[] = [];
  for (const term of HEXAGRAM_TERMS) pushUnique(queries, term);
  for (const entry of entries) {
    pushUnique(queries, entry.name);
    pushUnique(queries, entry.fullName);
    pushUnique(queries, firstHanRun(entry.guaci));
    for (const yao of entry.yaos || []) pushUnique(queries, firstHanRun(yao.text));
  }
  return queries;
}

async function main() {
  const root = process.env.MINGLI_CORPUS_ROOT || DEFAULT_CORPUS_ROOT;
  process.env.MINGLI_CORPUS_ROOT = root;
  process.env.MINGLI_CORPUS_ENABLED = '1';

  const { findCorpusCitations } = await import('../src/lib/corpus/search');
  const hexagramQueries = buildHexagramQueries();
  const baziQueries = BAZI_TERMS;
  const buildModule = async (module: 'hexagram' | 'bazi' | 'ziwei', queries: string[]) => {
    const citationsByKey = new Map<string, Awaited<ReturnType<typeof findCorpusCitations>>[number]>();

    for (const query of queries) {
      const citations = await findCorpusCitations({
        module,
        queries: [query],
        maxResults: 3,
        maxPerSkill: 1,
        snippetChars: 180,
      });

      for (const citation of citations) {
        const key = `${citation.query}:${citation.skillId}:${citation.file}:${citation.line}:${citation.snippet}`;
        if (!citationsByKey.has(key)) citationsByKey.set(key, citation);
      }
    }

    return [...citationsByKey.values()].sort((a, b) =>
      b.priority - a.priority || a.query.localeCompare(b.query, 'zh-Hans-CN') || a.line - b.line
    );
  };

  const index = {
    version: 1,
    generatedAt: new Date().toISOString(),
    modules: {
      hexagram: await buildModule('hexagram', hexagramQueries),
      bazi: await buildModule('bazi', baziQueries),
      ziwei: await buildModule('ziwei', ZIWEI_TERMS),
    },
  };

  fs.writeFileSync(OUT_FILE, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({
    ok: true,
    corpusRoot: root,
    output: OUT_FILE,
    queries: {
      hexagram: hexagramQueries.length,
      bazi: baziQueries.length,
      ziwei: ZIWEI_TERMS.length,
    },
    citations: {
      hexagram: index.modules.hexagram.length,
      bazi: index.modules.bazi.length,
      ziwei: index.modules.ziwei.length,
    },
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
