"use client";

// 起名协作 — 邀请家人按钮 + 创建 session + 显示邀请码 / 链接 / 二维码占位
// D1: 同步流程 — 点按钮 → POST 创建 session → 显示 modal
// D4: 接 Yjs 后实时同步, 这块 UI 不动

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLang } from "@/lib/i18n";

type Lang = ReturnType<typeof useLang>;

function localized(lang: Lang, simplified: string, traditional: string, english: string) {
  if (lang === "en") return english;
  if (lang === "zh-TW") return traditional;
  return simplified;
}

interface BirthInfo {
  surname: string;
  gender: "male" | "female";
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  longitude: number | null;
  trueSolarTime: boolean;
}

interface CreateSessionResponse {
  ok: boolean;
  sessionId: string;
  inviteCode: string;
  shareUrl: string;
  expiresAt: string;
}

interface InviteCollabButtonProps {
  birth: BirthInfo;
  onAuthRequired?: () => void;
  loggedIn: boolean;
}

export function InviteCollabButton({ birth, onAuthRequired, loggedIn }: InviteCollabButtonProps) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [session, setSession] = useState<CreateSessionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);

  async function createSession() {
    if (!loggedIn) {
      onAuthRequired?.();
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const r = await fetch("/api/naming/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          surname: birth.surname,
          gender: birth.gender,
          birth: {
            year: birth.year,
            month: birth.month,
            day: birth.day,
            hour: birth.hour,
            minute: birth.minute,
          },
          longitude: birth.longitude,
          trueSolarTime: birth.trueSolarTime,
          visibility: "private",
        }),
      });
      const data = await r.json();
      if (!r.ok || !data.ok) {
        setError(data.error ?? "创建失败");
        return;
      }
      setSession(data);
    } catch (e: any) {
      setError(e?.message ?? "网络错误");
    } finally {
      setCreating(false);
    }
  }

  const inviteLink = session
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/naming/collab/${session.sessionId}`
    : "";

  const shareText = session
    ? localized(
        lang,
        `【mingli 起名协作】一起给宝宝选名字\n邀请码: ${session.inviteCode}\n打开链接加入: ${inviteLink}`,
        `【mingli 起名協作】一起給寶寶選名字\n邀請碼: ${session.inviteCode}\n打開連結加入: ${inviteLink}`,
        `【mingli naming collab】Choose a baby name together\nInvite code: ${session.inviteCode}\nOpen link to join: ${inviteLink}`,
      )
    : "";

  async function copyField(text: string, field: "link" | "code") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(field);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // fallback: 选中文本
      const el = document.getElementById(
        field === "link" ? "invite-link" : "invite-code",
      );
      if (el && "select" in el) (el as HTMLInputElement).select();
    }
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setOpen(true);
          if (!session) createSession();
        }}
        className="w-full"
        size="lg"
      >
        {localized(lang, "👨‍👩‍👧 邀请家人一起选", "👨‍👩‍👧 邀請家人一起選", "👨‍👩‍👧 邀请家人一起选")}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <Card
            className="w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-heading text-lg font-semibold">
                    {localized(lang, "邀请家人一起选", "邀請家人一起選", "邀请家人一起选")}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {localized(
                      lang,
                      "把链接发给家人, 一起投票选名。无需 mingli 账号, 微信扫码或点链接就能进。",
                      "把連結發給家人, 一起投票選名。無需 mingli 帳號, 微信掃碼或點連結就能進。",
                      "Send the link to family members to vote on names together. No mingli account needed — scan via WeChat or tap the link.",
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="关闭"
                >
                  ✕
                </button>
              </div>

              {creating && (
                <div className="text-sm text-muted-foreground">
                  {localized(lang, "生成邀请中…", "生成邀請中…", "生成邀请中…")}
                </div>
              )}

              {error && (
                <div className="text-sm text-destructive">{error}</div>
              )}

              {session && (
                <>
                  {/* 邀请码 — 6 位 */}
                  <div className="space-y-1">
                    <Label className="text-xs">
                      {localized(lang, "邀请码", "邀請碼", "邀请码")}
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="invite-code"
                        readOnly
                        value={session.inviteCode}
                        className="text-center font-mono text-lg tracking-widest"
                      />
                      <Button
                        variant="outline"
                        onClick={() => copyField(session.inviteCode, "code")}
                      >
                        {copied === "code" ? "✓" : "复制"}
                      </Button>
                    </div>
                  </div>

                  {/* 邀请链接 */}
                  <div className="space-y-1">
                    <Label className="text-xs">
                      {localized(lang, "邀请链接", "邀請連結", "邀请链接")}
                    </Label>
                    <div className="flex gap-2">
                      <Input id="invite-link" readOnly value={inviteLink} />
                      <Button
                        variant="outline"
                        onClick={() => copyField(inviteLink, "link")}
                      >
                        {copied === "link" ? "✓" : "复制"}
                      </Button>
                    </div>
                  </div>

                  {/* 微信分享草稿 */}
                  <div className="space-y-1">
                    <Label className="text-xs">
                      {localized(lang, "微信分享 (复制即发)", "微信分享 (複製即發)", "微信分享 (复制即发)")}
                    </Label>
                    <textarea
                      readOnly
                      value={shareText}
                      className="min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-xs"
                      onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                    />
                  </div>

                  {/* 进入协作页 */}
                  <Button
                    className="w-full"
                    onClick={() => {
                      window.location.href = `/naming/collab/${session.sessionId}`;
                    }}
                  >
                    {localized(lang, "进入协作页面 →", "進入協作頁面 →", "进入协作页面 →")}
                  </Button>

                  <p className="text-center text-[10px] text-muted-foreground/70">
                    {localized(
                                        lang,
                                        `链接 ${new Date(session.expiresAt).toLocaleDateString()} 后过期`,
                                        `連結 ${new Date(session.expiresAt).toLocaleDateString()} 後過期`,
                                        `Link expires on ${new Date(session.expiresAt).toLocaleDateString()}`,
                                      )}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}