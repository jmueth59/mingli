# mingli — 问卦

**Live site: https://mingli.dev**

An AI-assisted Chinese metaphysics (命理) web app covering I Ching （周易）, Zi Wei Dou Shu （紫微斗数）, Ba Zi （八字）, oracle lots （灵签）, and naming （起名）, following the framework of Ni Haixia's *Tian Ji* （倪海厦《天纪》).

The core design rule: **charts are computed deterministically by code; AI only explains them in plain language.**

- Chart casting （排盘） follows fixed, verifiable rules — solar terms （节气）, true solar time （真太阳时）, and the zi-hour day boundary （子时换日） — so the same birth data always produces the same chart.
- The AI layer interprets the computed hexagram / chart (hexagram and line texts, palaces, ten gods) and never invents chart data.
- Honest boundaries: no predictions of marriage dates, no medical diagnosis, no guaranteed outcomes. Content is for cultural study and entertainment reference.

## Features

- **I Ching** — cast a hexagram, changing lines, resulting hexagram, plain-language reading
- **Zi Wei Dou Shu** — full chart casting and deep-reading reports
- **Ba Zi** — four-pillars charting and analysis
- **Oracle lots & naming** — lot drawing with interpretations, name suggestions
- **Content library** — free, no-login reference: all 64 hexagrams, 50 oracle-lot texts, zodiac and almanac （黄历） lookup
- **Accounts & credits** — registration grants free AI readings; a Pro tier offers unlimited readings on the hosted site

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Deterministic charting engines in `src/` (calendar, solar-term, and chart logic)
- AI interpretation via server-side API routes; chart data is always computed before any model call

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. AI reading features require your own model-provider API keys configured via environment variables (`.env.local`, not committed); chart casting and the content library work without them.

## Verification

Charting correctness is guarded by baseline verification scripts — the same input must always produce the same chart:

```bash
npm run verify:all      # Ba Zi, Zi Wei, hexagram, lots, naming, almanac, auth, credits baselines
npm run verify:release  # typecheck + lint + full verification + production build
```

## Maintainer

Maintained by Chao Chen ([@jmueth59](https://github.com/jmueth59)) — primary maintainer. Issues and pull requests are welcome; please keep charting-rule changes reproducible (same input → same chart) and cite the classical source for any rule change.

## License

[MIT](LICENSE) © 2026 Chao Chen

---

问卦 mingli：周易 · 紫微 · 八字 · 灵签 · 起名。程序按固定规则排盘（节气、真太阳时、子时换日），结果可复验；AI 只负责白话解读，不凭空编造盘面。基于倪海厦《天纪》体系，仅供文化研究与娱乐参考，不构成现实决策建议。在线使用：https://mingli.dev
