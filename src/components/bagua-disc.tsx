"use client";

// 活卦盘 — 原创 canvas 八卦动态设计 (深底金盘)
// 中央太极约 40 秒一圈, 八卦环先天方位反向公转, 动爻朱砂高亮并报卦,
// 点按盘面逐爻起卦。帧循环异常保护 / 半径钳制 / 固定种子噪声 /
// prefers-reduced-motion 静态呈现 / 滚出视口暂停。

import { useEffect, useRef, useState } from "react";
import { toTraditional, useLang } from "@/lib/i18n";

// 八卦: bits 自下而上 (1=阳爻实线, 0=阴爻断线)
const TRIGRAMS = [
  { name: "乾", bits: [1, 1, 1], angle: -90 }, // 南 (上)
  { name: "兑", bits: [1, 1, 0], angle: -135 }, // 东南 (左上)
  { name: "离", bits: [1, 0, 1], angle: 180 }, // 东 (左)
  { name: "震", bits: [1, 0, 0], angle: 135 }, // 东北 (左下)
  { name: "坤", bits: [0, 0, 0], angle: 90 }, // 北 (下)
  { name: "艮", bits: [0, 0, 1], angle: 45 }, // 西北 (右下)
  { name: "坎", bits: [0, 1, 0], angle: 0 }, // 西 (右)
  { name: "巽", bits: [0, 1, 1], angle: -45 }, // 西南 (右上)
] as const;

const TRIGRAM_ORDER = ["乾", "兑", "离", "震", "巽", "坎", "艮", "坤"] as const;
const TRIGRAM_BITS: Record<string, readonly number[]> = {
  乾: [1, 1, 1],
  兑: [1, 1, 0],
  离: [1, 0, 1],
  震: [1, 0, 0],
  巽: [0, 1, 1],
  坎: [0, 1, 0],
  艮: [0, 0, 1],
  坤: [0, 0, 0],
};

// 六十四卦名: [上卦][下卦], 顺序同 TRIGRAM_ORDER
const HEXAGRAM_NAMES: Record<string, string[]> = {
  乾: ["乾为天", "天泽履", "天火同人", "天雷无妄", "天风姤", "天水讼", "天山遁", "天地否"],
  兑: ["泽天夬", "兑为泽", "泽火革", "泽雷随", "泽风大过", "泽水困", "泽山咸", "泽地萃"],
  离: ["火天大有", "火泽睽", "离为火", "火雷噬嗑", "火风鼎", "火水未济", "火山旅", "火地晋"],
  震: ["雷天大壮", "雷泽归妹", "雷火丰", "震为雷", "雷风恒", "雷水解", "雷山小过", "雷地豫"],
  巽: ["风天小畜", "风泽中孚", "风火家人", "风雷益", "巽为风", "风水涣", "风山渐", "风地观"],
  坎: ["水天需", "水泽节", "水火既济", "水雷屯", "水风井", "坎为水", "水山蹇", "水地比"],
  艮: ["山天大畜", "山泽损", "山火贲", "山雷颐", "山风蛊", "山水蒙", "艮为山", "山地剥"],
  坤: ["地天泰", "地泽临", "地火明夷", "地雷复", "地风升", "地水师", "地山谦", "坤为地"],
};

const LINE_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];

function trigramOf(bits: readonly number[]): string {
  for (const name of TRIGRAM_ORDER) {
    const b = TRIGRAM_BITS[name];
    if (b[0] === bits[0] && b[1] === bits[1] && b[2] === bits[2]) return name;
  }
  return "乾";
}

function hexagramName(lines: readonly number[]): string {
  const lower = trigramOf(lines.slice(0, 3));
  const upper = trigramOf(lines.slice(3, 6));
  return HEXAGRAM_NAMES[upper][TRIGRAM_ORDER.indexOf(lower as (typeof TRIGRAM_ORDER)[number])];
}

// 固定种子随机 (mulberry32), 保证每次渲染质感一致
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOLD = "#c9a86a";
const GOLD_LIGHT = "#e6c98c";
const PAPER = "#efe6d0";
const INK = "#0b0a08";
const VERMILION = "#c8432b";

interface DiscState {
  lines: number[]; // 自下而上六爻
  movingLine: number; // -1 无
  casting: number; // 起卦进度: 已生成爻数, -1 非起卦中
  taijiAngle: number;
  ringAngle: number;
}

export function BaguaDisc() {
  const lang = useLang();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<DiscState>({
    lines: [1, 0, 1, 0, 1, 1], // 风火家人
    movingLine: -1,
    casting: -1,
    taijiAngle: 0,
    ringAngle: 0,
  });
  const [readout, setReadout] = useState<{ zh: string; en: string }>({
    zh: "风火家人 · 静候一爻",
    en: "Wind over Fire — awaiting a moving line",
  });
  const [castingUi, setCastingUi] = useState(false);

  const c = (zh: string, en: string) =>
    lang === "en" ? en : lang === "zh-TW" ? toTraditional(zh) : zh;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rng = mulberry32(20261222);
    // 盘外微尘 (固定种子)
    const motes = Array.from({ length: 90 }, () => ({
      r: 0.52 + rng() * 0.46,
      a: rng() * Math.PI * 2,
      s: 0.6 + rng() * 1.4,
      o: 0.12 + rng() * 0.4,
    }));

    let size = 0;
    let raf = 0;
    let running = true;
    let visible = true;
    let last = performance.now();
    let flipTimer = 0;
    let castTimer = 0;
    let nextFlipIn = 900; // 打开 900ms 内首次动爻, 让动效立刻可见
    let flipCount = 0;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      size = Math.max(0, Math.min(rect.width, rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(size * dpr));
      canvas.height = Math.max(1, Math.round(size * dpr));
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) draw(performance.now());
    };

    const drawBar = (
      x: number,
      y: number,
      w: number,
      h: number,
      yang: boolean,
      color: string,
    ) => {
      ctx.fillStyle = color;
      if (yang) {
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
      } else {
        const seg = w * 0.42;
        ctx.fillRect(x - w / 2, y - h / 2, seg, h);
        ctx.fillRect(x + w / 2 - seg, y - h / 2, seg, h);
      }
    };

    const draw = (now: number) => {
      const st = stateRef.current;
      const cx = size / 2;
      const cy = size / 2;
      const R = Math.max(0, size * 0.485);
      ctx.clearRect(0, 0, size, size);

      // 盘下淡影
      const shadow = ctx.createRadialGradient(cx, cy + R * 0.06, R * 0.1, cx, cy + R * 0.06, R * 1.02);
      shadow.addColorStop(0, "rgba(0,0,0,0.55)");
      shadow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(cx, cy + R * 0.06, Math.max(0, R * 1.02), 0, Math.PI * 2);
      ctx.fill();

      // 微尘
      for (const m of motes) {
        const a = m.a + st.ringAngle * 0.35;
        ctx.fillStyle = `rgba(201,168,106,${m.o})`;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * R * m.r, cy + Math.sin(a) * R * m.r, Math.max(0, m.s), 0, Math.PI * 2);
        ctx.fill();
      }

      // 六十四卦刻度环
      ctx.strokeStyle = "rgba(201,168,106,0.28)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2 + st.ringAngle;
        const long = i % 8 === 0;
        const r1 = R * 0.965;
        const r0 = R * (long ? 0.915 : 0.94);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
      // 环线
      for (const rr of [0.985, 0.9, 0.68]) {
        ctx.strokeStyle = "rgba(201,168,106,0.4)";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, R * rr), 0, Math.PI * 2);
        ctx.stroke();
      }

      // 八卦环: 先天方位, 反向公转
      const lower = trigramOf(st.lines.slice(0, 3));
      const upper = trigramOf(st.lines.slice(3, 6));
      for (const tri of TRIGRAMS) {
        const a = (tri.angle * Math.PI) / 180 + st.ringAngle;
        const gx = cx + Math.cos(a) * R * 0.795;
        const gy = cy + Math.sin(a) * R * 0.795;
        const active = tri.name === lower || tri.name === upper;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(a + Math.PI / 2);
        const bw = R * 0.115;
        const bh = Math.max(2, R * 0.016);
        const gap = R * 0.038;
        // 自下而上: 下爻靠盘心 (局部 +y 向外, 故下爻在 +gap)
        for (let i = 0; i < 3; i++) {
          const isMoving =
            st.movingLine >= 0 &&
            ((tri.name === lower && i === st.movingLine) ||
              (tri.name === upper && i + 3 === st.movingLine));
          drawBar(
            0,
            gap - i * gap,
            bw,
            bh,
            tri.bits[i] === 1,
            isMoving ? VERMILION : active ? GOLD_LIGHT : GOLD,
          );
        }
        ctx.restore();
        // 卦名
        const nx = cx + Math.cos(a) * R * 0.705;
        const ny = cy + Math.sin(a) * R * 0.705;
        ctx.fillStyle = active ? GOLD_LIGHT : "rgba(201,168,106,0.75)";
        ctx.font = `${Math.max(11, R * 0.052)}px "Songti SC","STSong","Noto Serif CJK SC",serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tri.name, nx, ny);
      }

      // 中央太极 (黑白平涂, 约 40 秒一圈)
      const tr = Math.max(0, R * 0.6);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(st.taijiAngle);
      // 阳鱼 (纸白)
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.arc(0, 0, tr, -Math.PI / 2, Math.PI / 2);
      ctx.arc(0, tr / 2, Math.max(0, tr / 2), Math.PI / 2, -Math.PI / 2, true);
      ctx.arc(0, -tr / 2, Math.max(0, tr / 2), Math.PI / 2, -Math.PI / 2, false);
      ctx.closePath();
      ctx.fill();
      // 阴鱼 (墨黑)
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, 0, tr, Math.PI / 2, Math.PI * 1.5);
      ctx.arc(0, -tr / 2, Math.max(0, tr / 2), -Math.PI / 2, Math.PI / 2, true);
      ctx.arc(0, tr / 2, Math.max(0, tr / 2), -Math.PI / 2, Math.PI / 2, false);
      ctx.closePath();
      ctx.fill();
      // 阴阳眼
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, -tr / 2, Math.max(0, tr * 0.13), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.arc(0, tr / 2, Math.max(0, tr * 0.13), 0, Math.PI * 2);
      ctx.fill();
      // 盘缘金线 + 微毛边
      ctx.strokeStyle = "rgba(201,168,106,0.85)";
      ctx.lineWidth = Math.max(1, R * 0.006);
      ctx.beginPath();
      ctx.arc(0, 0, tr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 起卦中: 六爻逐条生成 (盘心下方小卦象)
      if (st.casting >= 0) {
        const bw = R * 0.34;
        const bh = Math.max(3, R * 0.022);
        const gap = R * 0.055;
        const baseY = cy + gap * 2.5;
        for (let i = 0; i < st.casting && i < 6; i++) {
          drawBar(cx, baseY - i * gap, bw, bh, st.lines[i] === 1, i === st.movingLine ? VERMILION : GOLD_LIGHT);
        }
      }
      void now;
    };

    const flipLine = () => {
      const st = stateRef.current;
      if (st.casting >= 0) return;
      const idx = flipCount === 0 ? 0 : Math.floor(Math.random() * 6);
      flipCount += 1;
      const before = hexagramName(st.lines);
      st.lines = st.lines.map((v, i) => (i === idx ? (v === 1 ? 0 : 1) : v));
      st.movingLine = idx;
      const after = hexagramName(st.lines);
      setReadout({
        zh: `${before} · ${LINE_NAMES[idx]}动 · 之卦 ${after}`,
        en: `${before} · line ${idx + 1} moves · becomes ${after}`,
      });
    };

    const frame = (now: number) => {
      if (!running) return;
      try {
        const dt = Math.min(100, now - last);
        last = now;
        if (visible && !reduced) {
          const st = stateRef.current;
          st.taijiAngle += (dt / 1000) * ((Math.PI * 2) / 40);
          st.ringAngle -= (dt / 1000) * ((Math.PI * 2) / 110);
          flipTimer += dt;
          if (flipTimer >= nextFlipIn) {
            flipTimer = 0;
            nextFlipIn = 4200 + Math.random() * 1600;
            flipLine();
          }
          if (st.casting >= 0) {
            castTimer += dt;
            if (castTimer >= 200) {
              castTimer = 0;
              st.casting += 1;
              if (st.casting > 6) {
                st.casting = -1;
                setCastingUi(false);
                setReadout({
                  zh: `得卦 ${hexagramName(st.lines)} · ${LINE_NAMES[st.movingLine]}动`,
                  en: `Cast: ${hexagramName(st.lines)} · line ${st.movingLine + 1} moves`,
                });
              }
            }
          }
          // 视差倾斜 (轻 3D)
          tilt.x += (tilt.tx - tilt.x) * 0.06;
          tilt.y += (tilt.ty - tilt.y) * 0.06;
          wrap.style.transform = `perspective(900px) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`;
          draw(now);
        }
      } catch {
        // 单帧异常不冻结动画: finally 仍调度下一帧
      } finally {
        if (running && !reduced) raf = requestAnimationFrame(frame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      tilt.ty = px * 7;
      tilt.tx = -py * 7;
    };
    const onPointerLeave = () => {
      tilt.tx = 0;
      tilt.ty = 0;
    };

    const cast = () => {
      const st = stateRef.current;
      if (st.casting >= 0) return;
      st.lines = Array.from({ length: 6 }, () => (Math.random() < 0.5 ? 1 : 0));
      st.movingLine = Math.floor(Math.random() * 6);
      st.casting = 0;
      castTimer = 0;
      setCastingUi(true);
      setReadout({ zh: "起卦中 · 六爻逐条生成", en: "Casting · six lines forming" });
      if (reduced) {
        st.casting = -1;
        setCastingUi(false);
        setReadout({
          zh: `得卦 ${hexagramName(st.lines)} · ${LINE_NAMES[st.movingLine]}动`,
          en: `Cast: ${hexagramName(st.lines)} · line ${st.movingLine + 1} moves`,
        });
        draw(performance.now());
      }
    };
    castRef.current = cast;

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        last = performance.now();
      },
      { threshold: 0.05 },
    );
    io.observe(wrap);
    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerleave", onPointerLeave);
    if (!reduced) raf = requestAnimationFrame(frame);
    else draw(performance.now());

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const castRef = useRef<() => void>(() => {});

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={wrapRef}
        role="button"
        tabIndex={0}
        aria-label={c("活卦盘，点按起卦", "Bagua disc — tap to cast a hexagram")}
        className="relative aspect-square w-[min(88vw,520px)] cursor-pointer touch-manipulation select-none will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade/60 rounded-full"
        onClick={() => castRef.current()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            castRef.current();
          }
        }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 m-auto" aria-hidden="true" />
      </div>
      <div
        aria-live="polite"
        className="flex items-center gap-3 text-sm tracking-[0.08em] text-brand"
      >
        <span className="inline-block size-1.5 rounded-full bg-vermilion" aria-hidden="true" />
        <span className="font-heading">{c(readout.zh, readout.en)}</span>
        <span className="text-xs text-muted-foreground">
          {castingUi ? "" : c("点按盘面起卦", "Tap the disc to cast")}
        </span>
      </div>
    </div>
  );
}
