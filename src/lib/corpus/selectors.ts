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
];

function pushUnique(values: string[], value: string | null | undefined) {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length < 1) return;
  if (!values.includes(trimmed)) values.push(trimmed);
}

function firstHanRun(text: string) {
  return text.match(/[\u3400-\u9fff]{2,8}/)?.[0] || null;
}

export function buildHexagramCorpusQueries(input: {
  question: string;
  hexagramName: string;
  guaci: string;
  changedHexagramName?: string | null;
  movingLines?: { text: string }[];
}) {
  const queries: string[] = [];

  pushUnique(queries, input.hexagramName.replace(/卦$/, ''));
  pushUnique(queries, input.hexagramName);
  pushUnique(queries, input.changedHexagramName?.replace(/卦$/, ''));
  pushUnique(queries, firstHanRun(input.guaci));

  for (const line of input.movingLines || []) {
    pushUnique(queries, firstHanRun(line.text));
  }

  for (const term of HEXAGRAM_TERMS) {
    if (input.question.includes(term) || input.guaci.includes(term)) {
      pushUnique(queries, term);
    }
  }

  return queries.slice(0, 10);
}
