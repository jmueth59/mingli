import type { CorpusCitation } from './types';

export function formatCitationsForPrompt(citations: CorpusCitation[], maxItems = 5) {
  const items = citations
    .filter((citation) => citation.sourceId && citation.evidenceGrade && citation.allowedUse)
    .slice(0, maxItems);
  if (!items.length) return '';

  const lines = items.map((citation, index) => {
    const source = `${citation.sourceName} · ${citation.volume}`;
    const evidence = `[${citation.sourceId} · ${citation.evidenceGrade} · ${citation.allowedUse}] `;
    return `${index + 1}. ${evidence}《${source}》第 ${citation.line} 行（关键词: ${citation.query}）: ${citation.snippet}`;
  });

  return `【可核验资料短引】
${lines.join('\n')}

引用规则:
- S1 只可作短引，S2 只可作交叉核验；两者都不得覆盖机械排盘事实或独立建立未验证规则。
- 只能引用上方短句，不得把未提供的资料内容当作原文；若短引不足以支持判断，请写"资料短引未明示"。
- 不得仅凭短引生成医疗诊断、投资指令或确定性人生结论。`;
}
