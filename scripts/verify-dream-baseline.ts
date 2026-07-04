import { DREAM_LIST, findDreamEntry } from '../src/lib/dream/dream-list';
import { parseInterpretSections } from '../src/lib/interpret/format';
import { mockDreamStream } from '../src/lib/interpret/mock';
import { buildInterpretPrompt } from '../src/lib/interpret/prompts';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

async function collect(stream: AsyncGenerator<string, void, void>): Promise<string> {
  let output = '';
  for await (const chunk of stream) output += chunk;
  return output;
}

async function main() {
  assert(DREAM_LIST.length >= 20, 'dream keyword library should have enough baseline entries');
  assert(DREAM_LIST.every((entry) => entry.keywords.length > 0), 'every dream entry should have keywords');
  assert(DREAM_LIST.every((entry) => ['吉', '凶', '中'].includes(entry.category)), 'every dream entry should have valid category');

  const snake = findDreamEntry('我梦见家里有一条青蛇, 没有咬我。');
  assertEqual('general snake should match snake entry', snake?.category, '吉');
  assert(snake?.keywords.includes('蛇'), 'general snake should include snake keyword');

  const snakeBite = findDreamEntry('昨晚梦见自己被蛇咬, 醒来很紧张。');
  assertEqual('specific snake bite should override general snake', snakeBite?.category, '凶');
  assert(snakeBite?.keywords.includes('被蛇咬'), 'specific snake bite should match longest keyword entry');

  const houseFire = findDreamEntry('梦到家中失火, 楼起火, 很慌。');
  assertEqual('specific fire should override general fire', houseFire?.category, '凶');
  assert(houseFire?.keywords.includes('家中失火'), 'specific fire should match longest keyword entry');

  const unknown = findDreamEntry('梦到一串没有意义的符号在墙上移动。');
  assertEqual('unknown dream should return null', unknown, null);

  const prompt = buildInterpretPrompt({
    mode: 'dream',
    dreamText: '梦见自己被蛇咬, 但后来从水里游出来。',
    question: '这个梦跟最近的事业选择有关吗?',
    matchedEntry: snakeBite
      ? {
          keywords: snakeBite.keywords,
          category: snakeBite.category,
          meaning: snakeBite.meaning,
          modern: snakeBite.modern,
        }
      : null,
  });
  assert(prompt.user.includes('被蛇咬'), 'dream prompt should include current dream text');
  assert(prompt.user.includes('这个梦跟最近的事业选择有关吗?'), 'dream prompt should include user question');
  assert(prompt.user.includes(snakeBite?.meaning || ''), 'dream prompt should include matched traditional meaning');
  assert(prompt.system.includes('不要把梦境写成确定预言'), 'dream system should avoid deterministic prophecy');
  assert(prompt.system.includes('不作健康预言') || prompt.system.includes('疾病'), 'dream system should guard health/disaster claims');
  assert(!prompt.user.includes('[object Object]'), 'dream prompt must not serialize objects');
  assert(!prompt.user.includes('undefined'), 'dream prompt must not leak undefined');

  const mockText = await collect(mockDreamStream({
    mode: 'dream',
    dreamText: '梦见自己被蛇咬, 但后来从水里游出来。',
    question: '这个梦跟最近的事业选择有关吗?',
    matchedEntry: snakeBite
      ? {
          keywords: snakeBite.keywords,
          category: snakeBite.category,
          meaning: snakeBite.meaning,
          modern: snakeBite.modern,
        }
      : null,
  }));
  assert(mockText.includes('它不是预言'), 'dream mock should explicitly avoid prophecy');
  assert(!mockText.includes('大概率'), 'dream mock should avoid overconfident probability wording');
  assert(!mockText.includes('马上有好事'), 'dream mock should avoid deterministic lucky claims');
  const parsed = parseInterpretSections(mockText, 'dream');
  assert(parsed.sections.overview.length > 0, 'mock should parse overview section');
  assert(parsed.sections.master.length > 0, 'mock should parse master section');
  assert(parsed.sections.targeted.length > 0, 'mock should parse targeted section');
  assert(parsed.sections.action.length > 0, 'mock should parse action section');

  console.log(JSON.stringify({
    ok: true,
    checks: {
      libraryCount: DREAM_LIST.length,
      longestKeywordPriority: {
        snake: snake?.category,
        snakeBite: snakeBite?.category,
        houseFire: houseFire?.category,
      },
      unknownReturnsNull: unknown === null,
      promptReadable: true,
      mockSectionsParse: true,
      antiDeterministicClaims: true,
    },
  }, null, 2));
}

main();
