// 单页 OG image 生成 — public/og-{slug}.svg 各页独立品牌色
// 跑法: node scripts/build-og.mjs

import fs from 'node:fs';
import path from 'node:path';

const PAGES = [
  { slug: 'hexagram', title: '周易六爻', subtitle: 'AI 智能解读 · 倪海厦注解', emoji: '☰', color: '#fbbf24', bgFrom: '#0a0a0a', bgTo: '#1a0808' },
  { slug: 'qian',     title: '灵签',     subtitle: '50 支文化签诗 · AI 辅助解签', emoji: '🥢', color: '#f43f5e', bgFrom: '#0a0a0a', bgTo: '#1a0508' },
  { slug: 'ziwei',    title: '紫微斗数', subtitle: '12 宫命盘 · 14 主星',         emoji: '✨', color: '#a855f7', bgFrom: '#0a0a0a', bgTo: '#150818' },
  { slug: 'bazi',     title: '八字命盘', subtitle: '四柱推命 · 大运流年',         emoji: '☯', color: '#10b981', bgFrom: '#0a0a0a', bgTo: '#051a0e' },
  { slug: 'naming',   title: '智能起名', subtitle: '喜用神 · 三才五格',           emoji: '名', color: '#ec4899', bgFrom: '#0a0a0a', bgTo: '#1a0510' },
  { slug: 'my',       title: '我的解读', subtitle: '历史记录 · 永久保存',         emoji: '📚', color: '#a1a1aa', bgFrom: '#0a0a0a', bgTo: '#18181b' },
];

function buildSvg(p) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bgFrom}"/>
      <stop offset="100%" stop-color="${p.bgTo}"/>
    </linearGradient>
    <radialGradient id="glow" cx="35%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${p.color}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <text x="100" y="380" font-family="Songti SC, SimSun, serif" font-size="320" fill="${p.color}" opacity="0.85">${p.emoji}</text>

  <text x="600" y="280" font-family="Songti SC, Noto Serif SC, serif" font-size="90" font-weight="700" fill="#fef3c7" letter-spacing="6">${p.title}</text>

  <text x="600" y="350" font-family="PingFang SC, Noto Sans SC, sans-serif" font-size="32" font-weight="400" fill="${p.color}" opacity="0.9">${p.subtitle}</text>

  <line x1="600" y1="400" x2="1100" y2="400" stroke="${p.color}" stroke-width="2" opacity="0.4"/>

  <text x="600" y="450" font-family="PingFang SC, Noto Sans SC, sans-serif" font-size="22" fill="#fef3c7" opacity="0.7">问卦 mingli · AI 命理解读师</text>

  <text x="600" y="570" font-family="Georgia, monospace" font-size="20" fill="${p.color}" opacity="0.8">mingli.dev</text>
</svg>`;
}

const PUBLIC = path.join(process.cwd(), 'public');
console.log('Writing 6 OG images to public/...');
for (const p of PAGES) {
  const filePath = path.join(PUBLIC, `og-${p.slug}.svg`);
  fs.writeFileSync(filePath, buildSvg(p));
  console.log(`  ✓ og-${p.slug}.svg`);
}
console.log('Done.');
