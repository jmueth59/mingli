import type { CorpusCitation } from './types';

export function formatCitationsForPrompt(citations: CorpusCitation[], maxItems = 5) {
  const items = citations.slice(0, maxItems);
  if (!items.length) return '';

  const lines = items.map((citation, index) => {
    const source = `${citation.sourceName} · ${citation.volume}`;
    return `${index + 1}. 《${source}》第 ${citation.line} 行（关键词: ${citation.query}）: ${citation.snippet}`;
  });

  return `【可核验原典短引】
${lines.join('\n')}

引用规则: 只能引用上方短句,不得把未提供的古籍内容当作原文; 若短引不足以支持判断,请写"原典短引未明示"。`;
}
