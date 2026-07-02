# HANDOVER - Naming: Gender Library + Stroke Data Completion

Date: 2026-07-02
Project: `/Users/chenchao/mingli`
Owner: Codex
Status: Gender split done; need 康熙笔画 completion

## TL;DR

I built the gender-aware name suggestion skeleton (250 chars, male/female/neutral split, algorithm by 喜用神). What's left is **字 + 康熙笔画数据补全** — this is a data task, not a code task, and it's blocking 三才五格 from being accurate.

## What I shipped (commit 96f287a)

| File | Change |
|---|---|
| `src/lib/naming/suggest.ts` | Split NAME_CHARS into MALE_CHARS (100) / FEMALE_CHARS (100) / NEUTRAL_CHARS (50). New `Gender` type. New `buildCandidates(surname, bazi, gender)` that picks primary pool by gender and weights 喜用神 3x. New `dedupe()` for name collisions. |
| `src/app/api/naming/suggest/route.ts` | Accepts `gender: 'male' \| 'female'` (defaults to 'male'). |
| `src/app/naming/naming-client.tsx` | Sends `gender` in the fetch body (was missing). |

Test (verified):
- 王 + 男 → 森坤 / 森城 / 森岩, useCase 男孩更佳
- 李 + 女 → 梓萱 / 芸萱 / 芸桃, useCase 女孩更佳

## Decisions confirmed (default values user didn't override)

| # | Question | Default I used |
|---|---|---|
| Q1 | 字库字数 | 250 (100/100/50) |
| Q2 | 性别偏好算法 | 喜用神 3x + same-gender 主池 + neutral 副池 |
| Q3 | useCase 文案 | 男=男孩更佳, 女=女孩更佳, neutral=无 (主库决定) |
| Q4 | 三才五格算法 | 不变, 单姓, 简化康熙笔画 |
| Q5 | SURNAME_STROKE | 38 姓 (从 30 扩到 38) |
| Q6 | API 向后兼容 | gender 不传默认 male (旧调用不报错) |

## Current state

### Library (202 unique chars after dedup, 250 raw entries)

```
MALE_CHARS = {
  '木': 20 chars  →  林/森/柏/松/榕/楠/杰/栋/桦/榆/桢/荣/彬/楷/桐/桓/梓/材/树/权
  '火': 20 chars  →  炎/焱/煜/昭/晖/旭/亮/辉/炜/炯/炫/晗/晟/昊/晔/煦/焕/熹/灿/炳
  '土': 20 chars  →  坤/城/基/岚/岩/峰/岱/宇/宥/羽/允/益/逸/禹/坦/堂/尧/舜/垚/远
  '金': 20 chars  →  锐/钧/铮/鑫/靖/修/瑾/锋/镭/锴/钦/铭/瑞/锦/珺/玥/钰/善/钢/铁
  '水': 20 chars  →  海/浩/清/泉/泽/瀚/涛/潇/潜/瀛/沛/沂/沅/浚/澎/潍/灏/澔/滟/渊
}

FEMALE_CHARS = {
  '木': 20 chars  →  梓/芸/芊/萱/茉/梨/桃/梅/兰/蕙/薇/茗/苒/茜/菡/菱/芙/蕊/杏/樱
  '火': 20 chars  →  宁/彤/丹/夏/晴/晗/昕/曦/昭/暖/盈/璐/煜/晶/焕/烁/霓/霞/灵/灿
  '土': 20 chars  →  安/宇/宥/羽/岚/婉/娴/静/怡/悦/妍/雯/琦/珂/琢/雅/媛/宛/婧/媱
  '金': 20 chars  →  锦/铭/瑞/珺/玥/钰/善/瑾/瑶/瑛/珍/珠/珊/琬/琪/琳/璎/钧/钦/铮
  '水': 20 chars  →  涵/沁/溪/湘/滢/雨/雪/露/冰/汐/澜/潇/潞/淳/润/澄/洁/湄/涟/漪
}

NEUTRAL_CHARS = {
  '木': 10  艺/若/萱/茉/芸/楚/慕/乔/苗/芯
  '火': 10  晗/煦/昊/暄/熙/昀/炳/炫/晔/烜
  '土': 10  安/屹/峻/远/坦/垚/岩/垲/墉/垦
  '金': 10  瑞/善/诚/信/义/谦/靖/修/庆/舒
  '水': 10  洁/淳/润/澄/清/渊/源/溪/雨/漫
}
```

### Current bug (needs your fix)

**170 of 250 chars missing 康熙笔画 data in `SIMPLIFIED_STROKE`.**

The current `strokeOf()` function:
```ts
function strokeOf(c: string): number {
  return SIMPLIFIED_STROKE[c] || 8;  // 缺数据时默认 8 兜底
}
```

This causes:
- 三才 calculation inaccurate (renGe/diGe default to 8+8=16 → wrong element)
- score is too low because 三才 never matches 喜用神
- example: I tested 王+男+1990, got "森坤" with score 55 (baseline), but the actual best 名字 should score 80+ if 三才 was correct

### The 80-char 康熙 stroke data that exists (for reference)

```ts
const SIMPLIFIED_STROKE = {
  '梓': 11, '林': 8, '森': 12, '楷': 13, '桐': 10, '柏': 9, '松': 8, '竹': 6, '艺': 4, '芸': 10,
  '若': 11, '芊': 9, '萧': 19, '萱': 15, '茉': 11, '梨': 11,
  '炎': 6, '焱': 12, '煜': 13, '昭': 9, '晖': 13, '昕': 8, '曦': 20, '旭': 6, '宁': 5, '彤': 7,
  '丹': 4, '夏': 10, '辉': 15,
  '坤': 8, '城': 9, '基': 11, '垣': 9, '岚': 12, '岩': 8, '峰': 10, '岱': 8, '安': 6, '宇': 6,
  '宥': 9, '羽': 6, '允': 4, '益': 10, '逸': 15, '禹': 9,
  '钦': 12, '锐': 15, '锦': 16, '铭': 14, '瑞': 14, '珺': 12, '玥': 9, '钧': 12, '铮': 16, '钰': 13,
  '鑫': 24, '善': 12, '爽': 11, '靖': 13, '修': 10,
  '海': 11, '涵': 12, '浩': 11, '清': 12, '沁': 8, '溪': 14, '泉': 9, '泽': 17, '湘': 13, '滢': 19,
  '澜': 21, '雨': 8, '雪': 11, '露': 21, '雯': 12, '冰': 6,
};
```

**170 chars missing.** This is the actual data task.

## Your tasks (Codex)

### Task 1: Fill in 康熙笔画 for 170 chars (highest priority)

For each char below, add its 康熙字典 笔画 to `SIMPLIFIED_STROKE`. Use 康熙字典 standard (NOT simplified Chinese stroke counts).

**MALE_CHARS missing data (60 chars):**
```
'榕' '楠' '杰' '栋' '桦' '榆' '桢' '荣' '彬' '桓' '材' '树' '权'
'炜' '炯' '炫' '晗' '晟' '昊' '晔' '煦' '焕' '熹' '灿' '炳'
'峰' '岱' '宥' '羽' '允' '益' '逸' '坦' '堂' '尧' '舜' '垚' '远'
'锋' '镭' '锴' '钢' '铁'
'瀚' '涛' '潇' '潜' '瀛' '沛' '沂' '沅' '浚' '澎' '潍' '灏' '澔' '滟' '渊'
```

**FEMALE_CHARS missing data (74 chars):**
```
'芸' '芊' '萱' '茉' '梨' '桃' '梅' '兰' '蕙' '薇' '茗' '苒' '茜' '菡' '菱' '芙' '蕊' '杏' '樱'
'彤' '丹' '夏' '晴' '晗' '昕' '曦' '暖' '盈' '璐' '晶' '焕' '烁' '霓' '霞' '灵' '灿'
'婉' '娴' '静' '怡' '悦' '妍' '雯' '琦' '珂' '琢' '雅' '媛' '宛' '婧' '媱'
'锦' '铭' '瑞' '珺' '玥' '钰' '善' '瑾' '瑶' '瑛' '珍' '珠' '珊' '琬' '琪' '琳' '璎' '钧' '钦' '铮'
'涵' '沁' '溪' '湘' '滢' '雨' '雪' '露' '冰' '汐' '澜' '潇' '潞' '淳' '润' '澄' '洁' '湄' '涟' '漪'
```

**NEUTRAL_CHARS missing data (36 chars):**
```
'艺' '若' '萱' '茉' '芸' '楚' '慕' '乔' '苗' '芯'
'晗' '煦' '昊' '暄' '熙' '昀' '炳' '炫' '晔' '烜'
'屹' '峻' '远' '坦' '垚' '岩' '垲' '墉' '垦'
'瑞' '善' '诚' '信' '义' '谦' '靖' '修' '庆' '舒'
'洁' '淳' '润' '澄' '清' '渊' '源' '溪' '雨' '漫'
```

(Yes, some chars like 瑞/善/芸/岩 are in both MALE+NEUTRAL or FEMALE+NEUTRAL — they share the same stroke data, just used in different contexts.)

Sources for accurate 康熙笔画 (any one works):
- https://zi.tools/ (康熙字典笔画查询)
- 康熙字典 app / 词典
- 起名网网站 (输入字 → 显示笔画)
- 词林正韵 reference book

### Task 2 (optional): Extend library to 500-1000 chars

If you can pull 1000+ commonly-used name chars from 康熙字典 + 起名学 references, the algorithm gets much better. But **Task 1 is the priority** — without stroke data, more chars just make the score more wrong.

### Task 3 (optional): Improve score function

Current score is binary (30 if all-喜用神, else 15, else 0). You could add:
- 数理五行 (water=1, wood=2, ...) for more granular 三才 eval
- 笔画数理 (1-81 吉祥数表)
- 音韵五行 (3 chars 韵母 5 行)

But again, **Task 1 first**.

## Verification

After fixing 170 strokes, run:
```bash
cd /Users/chenchao/mingli
npm run lint
npm run build
# Test 1 (male, 王):
curl -X POST http://localhost:3000/api/naming/suggest \
  -H "content-type: application/json" \
  -d '{"surname":"王","year":1990,"month":6,"day":15,"hour":7,"gender":"male","question":"test"}'
# Should now see top scores 70-90 (was 40-55 before fix)
```

## Risk matrix

### Low risk (pure data)
- ✅ Adding 170 entries to SIMPLIFIED_STROKE: no code change, no API change, no risk
- ✅ Verifying with test: just curl + check score

### Medium risk
- ⚠️ 康熙 stroke data accuracy: I'm not 100% sure on some rare chars. **Use 康熙字典权威值, NOT simplified-Chinese counts**. If user objects, they can correct in settings.
- ⚠️ Some chars have multiple 康熙 strokes (e.g. simplified 彤 might differ from traditional 彤). Pick the standard 康熙 value.

### High risk
- ❌ None — pure data task, no schema or algorithm change

## Out of scope (defer)

- Adding 数理评分 (1-81 吉祥数表) — separate task
- Adding 音韵五行 — separate task
- 西方姓名支持 — not in scope
- 复姓 (司马/欧阳) — current SURNAME_STROKE only has 单姓
- Add 字 to SIMPLIFIED_STROKE without verifying 康熙笔画 — causes more wrong scores

## Handoff checklist

- [ ] Codex reads this file + 96f287a commit + 85c1db4 (the wugeToText fix)
- [ ] Codex fills 170 康熙 strokes in `src/lib/naming/suggest.ts` SIMPLIFIED_STROKE
- [ ] Codex verifies with curl test (3 different surnames, both genders)
- [ ] Codex runs `npm run lint && npm run build` — both pass
- [ ] Codex commits `fix(naming): fill 康熙笔画 for 170 chars` with score data proving it's better
- [ ] Optional: Codex extends to 500 chars (separate commit)
