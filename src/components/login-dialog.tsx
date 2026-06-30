"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MingliSealMark } from "@/components/mingli-seal-mark";
import type { SessionUser } from "@/components/auth-context";
import { toTraditional, useLang, type Lang } from "@/lib/i18n";

// 动画开关:
//   - 默认 true (开启动画)
//   - URL 加 ?fx=0 → 关闭,?fx=1 → 强制开
//   - localStorage 记住 (key: mingli_fx)
const FX_KEY = "mingli_fx";
function useFx() {
  // 默认 true:SSR 就输出 mingli-fx-on,动画无需等 mount
  const [fx, setFxState] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URLSearchParams(window.location.search);
    const q = url.get("fx");
    if (q === "0") { localStorage.setItem(FX_KEY, "0"); setFxState(false); return; }
    if (q === "1") { localStorage.setItem(FX_KEY, "1"); setFxState(true); return; }
    const stored = localStorage.getItem(FX_KEY);
    if (stored === "0") { setFxState(false); return; }
    if (stored === "1") setFxState(true);
  }, []);
  function setFx(v: boolean) {
    setFxState(v);
    if (typeof window !== "undefined") localStorage.setItem(FX_KEY, v ? "1" : "0");
  }
  return { fx, setFx };
}

interface Props {
  open: boolean;
  onClose: () => void;
  onLogin: (user: SessionUser) => void | Promise<void>;
}

// 先天八卦：每卦三爻，true = 阳(实)，false = 阴(断)，自上而下
const TRIGRAMS: { name: string; en: string; lines: boolean[] }[] = [
  { name: "乾", en: "Heaven", lines: [true, true, true] },
  { name: "兑", en: "Lake", lines: [false, true, true] },
  { name: "离", en: "Fire", lines: [true, false, true] },
  { name: "震", en: "Thunder", lines: [false, false, true] },
  { name: "巽", en: "Wind", lines: [true, true, false] },
  { name: "坎", en: "Water", lines: [false, true, false] },
  { name: "艮", en: "Mountain", lines: [true, false, false] },
  { name: "坤", en: "Earth", lines: [false, false, false] },
];

const GOLD = "#d4b878";
const CINNABAR = "#c8412f";

function copy(lang: "zh" | "en") {
  if (lang === "en") {
    return {
      handle: "Register / Sign in",
      slogan: "Ask the oracle, know when to move",
      sub: "3,000 years of Chinese wisdom, read by AI",
      google: "Continue with Google",
      apple: "Continue with Apple",
      wechat: "WeChat QR sign-in",
      email: "Continue with email",
      or: "or",
      footnote: "Register or sign in to save readings and unlock full AI interpretations.",
      emailLabel: "Email address",
      sendCode: "Send code",
      sending: "Sending…",
      back: "Back",
      sentTo: "We sent a code to",
      codeLabel: "6-digit code",
      login: "Register / Sign in",
      verifying: "Verifying…",
      resend: "Send a new code",
      devCode: "Dev code",
      scanTitle: "Scan with WeChat",
      scanHint: "Open WeChat · Scan · Confirm sign-in",
      scanDemo: "Simulate a successful scan",
      errEmail: "Enter your email",
      errCode: "Enter the 6-digit code",
      guestLogin: "Continue as guest",
      disclaimer: "For cultural study and entertainment only",
    };
  }
  return {
    handle: "注册 / 登录",
    slogan: "问一卦 · 知进退",
    sub: "三千年东方智慧，AI 为你解读",
    google: "使用 Google 登录",
    apple: "使用 Apple 登录",
    wechat: "微信扫码登录",
    email: "邮箱验证码登录",
    or: "或",
    footnote: "注册或登录后可保存起卦历史 · 解锁完整 AI 解读",
    emailLabel: "邮箱地址",
    sendCode: "发送验证码",
    sending: "发送中…",
    back: "返回",
    sentTo: "验证码已发送至",
    codeLabel: "6 位验证码",
    login: "注册 / 登录",
    verifying: "验证中…",
    resend: "重新发送",
    devCode: "开发验证码",
    scanTitle: "打开微信扫一扫",
    scanHint: "打开微信 · 扫码 · 确认登录",
    scanDemo: "模拟扫码成功",
    errEmail: "请输入邮箱",
    errCode: "请输入 6 位验证码",
    guestLogin: "游客登录",
    disclaimer: "仅供文化研究与娱乐参考",
  };
}

function localizeCopy(lang: Lang): ReturnType<typeof copy> {
  const textLang = lang === "en" ? "en" : "zh";
  const base = copy(textLang);
  if (lang !== "zh-TW") return base;
  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => [key, toTraditional(value)]),
  ) as ReturnType<typeof copy>;
}

const HANDLE_W = 48; // 收起时露出的手柄宽度

export function LoginDialog({ open, onClose, onLogin }: Props) {
  const lang = useLang();
  const L = localizeCopy(lang);
  const baguaLang = lang === "en" ? "en" : "zh";
  const { fx, setFx } = useFx();
  const [step, setStep] = useState<"choose" | "email" | "email-code" | "wechat">("choose");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  // 抽屉展开状态: hover 展开; 正在操作 (pinned) 时不自动收起
  const [revealed, setRevealed] = useState(false);
  const [pinned, setPinned] = useState(false);

  // 挂载后先滑出一下提示存在, 随后自动收起 (除非鼠标已在上面)
  useEffect(() => {
    if (!open) {
      setRevealed(false);
      return;
    }
    setRevealed(true);
    const t = setTimeout(() => setRevealed((r) => (pinned ? r : false)), 2200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 离开 choose 步骤(进入表单)即固定展开，避免输入时被收起
  useEffect(() => {
    setPinned(step !== "choose");
  }, [step]);

  useEffect(() => {
    if (!open) {
      setStep("choose");
      setError(null);
      setCode("");
      setDevCode(null);
      setPinned(false);
    }
  }, [open]);

  // 始终渲染抽屉 (包括手柄), open 控制是否自动展开
  // 这样手柄常驻右边, 引导页不需要按钮触发
  // open=false 时完全不渲染 (关闭时不占空间) — 用 drawer body 内手柄 hover 触发
  const out = (open && revealed) || pinned;
  const showBody = open; // 抽屉内容只在 open=true 时渲染 (节流)

  // open=false 时不渲染整个 aside (手柄也隐藏)
  if (!open) return null;

  async function finishSession() {
    const meR = await fetch("/api/auth/me");
    const me = await meR.json();
    if (!me.user) throw new Error(lang === "en" ? "Session was not created" : "登录会话未创建");
    await onLogin(me.user);
    onClose();
  }

  async function requestOtp() {
    if (!email.trim()) return setError(L.errEmail);
    setError(null);
    setLoading(true);
    try {
      const r = await fetch("/api/auth/email/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "发送失败");
      if (data.devCode) setDevCode(data.devCode);
      setStep("email-code");
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    if (code.length !== 6) return setError(L.errCode);
    setError(null);
    setLoading(true);
    try {
      const r = await fetch("/api/auth/email/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "验证失败");
      await finishSession();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  // 社交登录：本地 demo 复用微信 mock 端点，真实接入时各自换成对应 OAuth 回调
  async function socialLogin(provider: string) {
    setError(null);
    setLoading(true);
    try {
      const r = await fetch("/api/auth/wechat/mock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: `${provider}_${Date.now()}` }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "登录失败");
      await finishSession();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  return (
    // 根层透明且不拦截事件，首页可见可点；只有抽屉本身接收事件
    <div className="pointer-events-none fixed inset-0 z-50">
      <aside
        className={`pointer-events-auto absolute right-0 top-0 flex h-full items-stretch ${fx ? "mingli-fx-on" : ""}`}
        style={{
          width: "min(390px, 92vw)",
          transform: out ? "translateX(0)" : `translateX(calc(100% - ${HANDLE_W}px))`,
          transition: "transform .5s cubic-bezier(.22,1,.36,1)",
        }}
        onPointerEnter={() => showBody && setRevealed(true)}
        onPointerLeave={() => !pinned && setRevealed(false)}
      >
        {/* 手柄：收起时唯一可见的竖条 */}
        <button
          onClick={() => setRevealed((r) => !r)}
          aria-label={L.handle}
          className="relative flex shrink-0 flex-col items-center justify-center gap-3"
          style={{
            width: HANDLE_W,
            background: "linear-gradient(180deg, rgba(20,15,16,0.92), rgba(10,8,9,0.96))",
            borderLeft: `1px solid ${GOLD}55`,
            boxShadow: `-8px 0 30px -12px ${GOLD}`,
          }}
        >
          <span style={{ color: out ? `${GOLD}` : `${GOLD}cc`, fontSize: 18 }}>{out ? "›" : "‹"}</span>
          <span
            className="tracking-[0.35em]"
            style={{ writingMode: "vertical-rl", color: "#ece2d2", fontSize: 14, fontFamily: "var(--font-heading, serif)" }}
          >
            {L.handle}
          </span>
          <span style={{ width: 18, height: 18 }}><Taiji /></span>
        </button>

        {/* 抽屉主体 */}
        <div
          className="relative flex-1 overflow-hidden"
          style={{
            background: "linear-gradient(180deg, rgba(22,16,19,0.96), rgba(10,8,9,0.98))",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            borderLeft: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          {/* 抽屉内的玄学背景：旋转八卦水印 + 星空 + 朱砂光晕，全部限制在抽屉内 */}
          {fx && <Starfield />}
          {/* 八卦放大且只露左半边:用负 right 把八卦向右推出抽屉,
              父级 overflow-hidden 自动裁切右半边 — 视觉上"半挂"在抽屉右缘 */}
          <div
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              right: "-50%",
              bottom: "-15%",
              width: 520,
              height: 520,
              opacity: 0.65,
              filter: "drop-shadow(0 0 18px rgba(200, 65, 47, 0.45))",
            }}
          >
            <div className="mingli-bagua-rot h-full w-full">
              <Bagua hovered={hovered} setHovered={setHovered} lang={baguaLang} />
            </div>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(120% 60% at 80% 30%, ${CINNABAR}1f, transparent 60%)` }}
          />

          {/* 动画开关齿轮 (右上角) */}
          <button
            onClick={() => setFx(!fx)}
            aria-label={fx ? "关闭动画" : "开启动画"}
            title={fx ? "关闭动画" : "开启动画"}
            className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border text-xs transition-colors"
            style={{
              borderColor: fx ? `${GOLD}88` : "rgba(255,255,255,0.18)",
              background: fx ? `${GOLD}1a` : "rgba(0,0,0,0.4)",
              color: fx ? GOLD : "rgba(255,255,255,0.55)",
            }}
          >
            {fx ? "✦" : "✧"}
          </button>

          {/* 内容：垂直居中 */}
          <div className="relative flex h-full flex-col justify-center px-7">
            <div className="mb-7 flex flex-col items-center text-center">
              <MingliSealMark className="size-12 drop-shadow-[0_0_20px_rgba(190,48,43,0.3)]" />
              <h2 className="mt-4 text-xl tracking-wide text-[#ece2d2]" style={{ fontFamily: "var(--font-heading, serif)" }}>
                {L.slogan}
              </h2>
              <p className="mt-1.5 text-xs tracking-wide" style={{ color: `${GOLD}cc` }}>{L.sub}</p>
            </div>

            {step === "choose" && (
              <div className="space-y-2.5">
                <SocialButton onClick={() => socialLogin("google")} disabled={loading} icon={<GoogleIcon />} label={L.google} />
                <SocialButton onClick={() => socialLogin("apple")} disabled={loading} icon={<AppleIcon />} label={L.apple} />
                <SocialButton onClick={() => setStep("wechat")} disabled={loading} icon={<WechatIcon />} label={L.wechat} />
                <div className="relative my-4 flex items-center justify-center">
                  <span className="absolute inset-x-0 top-1/2 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(212,184,120,0.25), transparent)" }} />
                  <span className="relative px-3 text-[11px] tracking-widest" style={{ color: "rgba(212,184,120,0.6)" }}>{L.or}</span>
                </div>
                <SocialButton onClick={() => setStep("email")} disabled={loading} icon={<MailIcon />} label={L.email} />
                {/* 游客登录 — drawer 打开后第一个屏就能直接点, 跳过所有验证 (跟 4 种登录方式视觉一致) */}
                <div className="relative my-4 flex items-center justify-center">
                  <span className="absolute inset-x-0 top-1/2 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(212,184,120,0.18), transparent)" }} />
                  <span className="relative px-3 text-[11px] tracking-widest" style={{ color: "rgba(212,184,120,0.5)" }}>{L.or}</span>
                </div>
                <SocialButton
                  onClick={() => {
                    window.localStorage.setItem("mingli_guest_mode", "1");
                    onClose();
                  }}
                  disabled={loading}
                  icon={<GuestIcon />}
                  label={L.guestLogin}
                />
                <p className="px-2 pt-3 text-center text-[11px] leading-relaxed text-white/35">{L.footnote}</p>
              </div>
            )}

            {step === "email" && (
              <div className="space-y-3">
                <Label htmlFor="email" className="text-sm text-white/70">{L.emailLabel}</Label>
                <Input id="email" type="email" placeholder="name@email.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus
                  className="border-white/10 bg-white/5 text-white placeholder:text-white/30" onKeyDown={(e) => e.key === "Enter" && requestOtp()} />
                <CardButton onClick={requestOtp} disabled={loading}>{loading ? L.sending : L.sendCode}</CardButton>
                <BackLink onClick={() => setStep("choose")} label={L.back} />
              </div>
            )}

            {step === "email-code" && (
              <div className="space-y-3">
                <p className="text-sm text-white/55">{L.sentTo} <span className="text-[#ece2d2]">{email}</span></p>
                {devCode && (
                  <div className="rounded-md border px-2 py-1.5 text-xs" style={{ borderColor: `${CINNABAR}55`, background: `${CINNABAR}1a`, color: GOLD }}>
                    🔧 {L.devCode}: <span className="ml-1 font-mono font-bold">{devCode}</span>
                  </div>
                )}
                <Label htmlFor="code" className="text-sm text-white/70">{L.codeLabel}</Label>
                <Input id="code" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6} placeholder="000000" value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus
                  className="border-white/10 bg-white/5 text-center font-mono text-2xl tracking-[0.5em] text-white placeholder:text-white/20"
                  onKeyDown={(e) => e.key === "Enter" && verifyOtp()} />
                <CardButton onClick={verifyOtp} disabled={loading || code.length !== 6}>{loading ? L.verifying : L.login}</CardButton>
                <BackLink onClick={() => { setStep("email"); setCode(""); setError(null); }} label={L.resend} />
                {/* 游客登录 — 跳过验证码, 直接以游客身份进 home */}
                <div className="relative my-2 flex items-center justify-center">
                  <span className="absolute inset-x-0 top-1/2 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(212,184,120,0.18), transparent)" }} />
                  <span className="relative px-3 text-[10px] tracking-widest" style={{ color: "rgba(212,184,120,0.5)" }}>{L.or}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    window.localStorage.setItem("mingli_guest_mode", "1");
                    onClose();
                  }}
                  className="rounded-xl border px-4 py-2.5 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white"
                  style={{ borderColor: "rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.03)" }}
                >
                  {L.guestLogin}
                </button>
              </div>
            )}

            {step === "wechat" && (
              <div className="flex flex-col items-center space-y-4">
                <p className="text-sm text-white/60">{L.scanTitle}</p>
                <div className="relative rounded-xl bg-white p-3" style={{ boxShadow: `0 0 30px -6px ${GOLD}` }}>
                  <QrPlaceholder />
                  <div className="mingli-ring absolute inset-0 flex items-center justify-center"><span style={{ width: 36, height: 36 }}><Taiji /></span></div>
                </div>
                <p className="text-[11px] tracking-wide text-white/40">{L.scanHint}</p>
                <CardButton onClick={() => socialLogin("wechat")} disabled={loading}>{loading ? L.verifying : L.scanDemo}</CardButton>
                <BackLink onClick={() => setStep("choose")} label={L.back} />
              </div>
            )}

            {error && <div className="mt-3 text-center text-sm" style={{ color: "#e8746a" }}>{error}</div>}

            <p className="mt-6 text-center text-[10px] tracking-widest text-white/25">{L.disclaimer}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

/* ---------- 子组件 ---------- */

function SocialButton({ onClick, disabled, icon, label }: { onClick: () => void; disabled?: boolean; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className="group flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm text-[#ece2d2] transition-all hover:border-[rgba(212,184,120,0.55)] disabled:opacity-50"
      style={{ borderColor: "rgba(212,184,120,0.18)", background: "rgba(255,255,255,0.03)" }}>
      <span className="flex h-5 w-5 items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      <span className="text-white/25 transition-transform group-hover:translate-x-0.5">›</span>
    </button>
  );
}

function CardButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Button onClick={onClick} disabled={disabled} className="w-full border-0 text-white"
      style={{ background: `linear-gradient(135deg, ${CINNABAR}, #9a2c20)`, boxShadow: `0 8px 24px -10px ${CINNABAR}` }}>
      {children}
    </Button>
  );
}

function BackLink({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="text-xs text-white/40 transition-colors hover:text-white/70">‹ {label}</button>
  );
}

function Bagua({ hovered, setHovered, lang }: { hovered: number | null; setHovered: (n: number | null) => void; lang: "zh" | "en" }) {
  const cx = 200, cy = 200, ringR = 158, barW = 46, barH = 8, gap = 6;
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full">
      <circle cx={cx} cy={cy} r={188} fill="none" stroke={GOLD} strokeOpacity={0.18} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={128} fill="none" stroke={CINNABAR} strokeOpacity={0.22} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={62} fill="none" stroke={GOLD} strokeOpacity={0.25} strokeWidth={1} />
      {TRIGRAMS.map((tg, i) => {
        const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const tx = cx + Math.cos(ang) * ringR;
        const ty = cy + Math.sin(ang) * ringR;
        const deg = (ang * 180) / Math.PI + 90;
        const active = hovered === i;
        return (
          <g key={tg.name} transform={`translate(${tx} ${ty}) rotate(${deg})`} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
            {tg.lines.map((yang, li) => {
              const y = (li - 1) * (barH + gap) - barH / 2;
              const color = active ? GOLD : "#b9a06f";
              const op = active ? 1 : 0.7;
              return yang ? (
                <rect key={li} x={-barW / 2} y={y} width={barW} height={barH} rx={1.5} fill={color} opacity={op} />
              ) : (
                <g key={li}>
                  <rect x={-barW / 2} y={y} width={barW / 2 - 4} height={barH} rx={1.5} fill={color} opacity={op} />
                  <rect x={4} y={y} width={barW / 2 - 4} height={barH} rx={1.5} fill={color} opacity={op} />
                </g>
              );
            })}
            <text x={0} y={36} textAnchor="middle" transform={`rotate(${-deg} 0 36)`} fontSize={11} fill="#8a7c5a" style={{ fontFamily: "serif" }}>
              {lang === "en" ? tg.en : tg.name}
            </text>
          </g>
        );
      })}
      <g transform={`translate(${cx} ${cy})`} opacity={0.85}>
        <circle r={40} fill="none" stroke={GOLD} strokeOpacity={0.4} strokeWidth={1.2} />
        <path d="M0 -40 A40 40 0 0 1 0 40 A20 20 0 0 1 0 0 A20 20 0 0 0 0 -40 Z" fill={CINNABAR} opacity={0.5} />
        <circle cx={0} cy={-20} r={5} fill="#0a0708" />
        <circle cx={0} cy={20} r={5} fill={CINNABAR} opacity={0.6} />
      </g>
    </svg>
  );
}

function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Star = { x: number; y: number; r: number; tw: number; vx: number; vy: number };
    let stars: Star[] = [];
    function resize() {
      w = parent!.clientWidth;
      h = parent!.clientHeight;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      canvas!.style.width = w + "px";
      canvas!.style.height = h + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.floor((w * h) / 7000);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.3,
        tw: Math.random() * Math.PI * 2, vx: (Math.random() - 0.5) * 0.05, vy: (Math.random() - 0.5) * 0.05,
      }));
    }
    function frame() {
      ctx!.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.tw += 0.02;
        if (!reduce) { s.x += s.vx; s.y += s.vy; }
        if (s.x < 0) s.x = w; if (s.x > w) s.x = 0;
        if (s.y < 0) s.y = h; if (s.y > h) s.y = 0;
        const a = 0.3 + Math.sin(s.tw) * 0.3;
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(222,200,140,${a})`;
        ctx!.fill();
      }
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x, dy = stars[i].y - stars[j].y, d2 = dx * dx + dy * dy;
          if (d2 < 6000) {
            ctx!.beginPath();
            ctx!.moveTo(stars[i].x, stars[i].y);
            ctx!.lineTo(stars[j].x, stars[j].y);
            ctx!.strokeStyle = `rgba(212,184,120,${0.12 * (1 - d2 / 6000)})`;
            ctx!.lineWidth = 0.5;
            ctx!.stroke();
          }
        }
      }
      raf = requestAnimationFrame(frame);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0" />;
}

function QrPlaceholder() {
  const cells = 21;
  const rng = (i: number, j: number) => (i * 31 + j * 17 + i * j) % 7 > 3;
  return (
    <svg viewBox="0 0 210 210" className="h-36 w-36">
      <rect width="210" height="210" fill="#fff" />
      {Array.from({ length: cells }).map((_, i) =>
        Array.from({ length: cells }).map((_, j) =>
          rng(i, j) ? <rect key={`${i}-${j}`} x={i * 10} y={j * 10} width={10} height={10} fill="#111" /> : null
        )
      )}
      {[[0, 0], [140, 0], [0, 140]].map(([x, y], k) => (
        <g key={k}>
          <rect x={x} y={y} width={70} height={70} fill="#fff" />
          <rect x={x + 5} y={y + 5} width={60} height={60} fill="#111" />
          <rect x={x + 15} y={y + 15} width={40} height={40} fill="#fff" />
          <rect x={x + 25} y={y + 25} width={20} height={20} fill="#111" />
        </g>
      ))}
    </svg>
  );
}

function Taiji() {
  return (
    <svg viewBox="0 0 60 60" className="h-full w-full">
      <circle cx="30" cy="30" r="29" fill="#fff" stroke="#c8412f" strokeWidth="1.5" />
      <path d="M30 1 A29 29 0 0 1 30 59 A14.5 14.5 0 0 1 30 30 A14.5 14.5 0 0 0 30 1 Z" fill="#c8412f" />
      <circle cx="30" cy="15.5" r="4" fill="#fff" />
      <circle cx="30" cy="44.5" r="4" fill="#c8412f" />
    </svg>
  );
}

/* ---------- 图标 ---------- */

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]">
      <path fill="#4285F4" d="M21.6 12.2c0-.66-.06-1.3-.17-1.9H12v3.9h5.5c-.24 1.3-.97 2.4-2.06 3.13v2.6h3.33C20.7 18.1 21.6 15.4 21.6 12.2z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.33-2.6c-.92.62-2.1.98-3.29.98-2.53 0-4.67-1.7-5.44-4H3.13v2.6A10 10 0 0 0 12 22z" />
      <path fill="#FBBC05" d="M6.56 13.95A6 6 0 0 1 6.24 12c0-.68.12-1.34.32-1.95V7.45H3.13A10 10 0 0 0 2 12c0 1.6.38 3.13 1.13 4.55z" />
      <path fill="#EA4335" d="M12 5.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.99 14.7 2 12 2A10 10 0 0 0 3.13 7.45l3.43 2.6C7.33 7.68 9.47 5.98 12 5.98z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="#fff">
      <path d="M16.36 12.78c.02 2.3 2.02 3.07 2.04 3.08-.02.05-.32 1.1-1.06 2.18-.64.94-1.3 1.87-2.35 1.89-1.03.02-1.36-.61-2.54-.61s-1.55.59-2.52.63c-1.01.04-1.78-1.01-2.42-1.95-1.32-1.91-2.33-5.4-.97-7.76.67-1.17 1.88-1.91 3.18-1.93.99-.02 1.93.67 2.54.67.6 0 1.75-.83 2.95-.71.5.02 1.91.2 2.81 1.53-.07.05-1.68.98-1.66 2.93M14.5 6.6c.54-.65.9-1.56.8-2.46-.78.03-1.71.52-2.27 1.17-.5.57-.94 1.5-.82 2.38.86.07 1.75-.44 2.29-1.09" />
    </svg>
  );
}

function WechatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="#3eb96f">
      <path d="M8.7 4C4.99 4 2 6.5 2 9.6c0 1.74.96 3.3 2.46 4.34L3.8 16l2.2-1.16c.62.18 1.28.3 1.96.34-.13-.46-.2-.95-.2-1.45 0-2.86 2.72-5.13 6.06-5.13.2 0 .4 0 .6.03C13.9 5.9 11.55 4 8.7 4m-2.2 3.2a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8m4.4 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8" />
      <path d="M22 13.6c0-2.5-2.46-4.55-5.5-4.55s-5.5 2.04-5.5 4.55 2.46 4.55 5.5 4.55c.6 0 1.18-.09 1.72-.25L20 19l-.5-1.4c1.5-.83 2.5-2.2 2.5-4m-7.2-1.5a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5m3.4 0a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke={GOLD} strokeWidth="1.6">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M4 7l8 5 8-5" />
    </svg>
  );
}

function GuestIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke={GOLD} strokeWidth="1.6">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </svg>
  );
}
