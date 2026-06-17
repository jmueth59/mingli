"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  open: boolean;
  onClose: () => void;
  onLogin: (user: { id: string; email: string | null; nickname: string | null }) => void;
}

export function LoginDialog({ open, onClose, onLogin }: Props) {
  const [step, setStep] = useState<'choose' | 'email' | 'email-code'>('choose');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function requestOtp() {
    if (!email.trim()) {
      setError('请输入邮箱');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const r = await fetch('/api/auth/email/request', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || '发送失败');
      if (data.devCode) setDevCode(data.devCode);
      setStep('email-code');
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    if (code.length !== 6) {
      setError('请输入 6 位验证码');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const r = await fetch('/api/auth/email/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || '验证失败');
      // 拉用户信息
      const meR = await fetch('/api/auth/me');
      const me = await meR.json();
      onLogin(me.user);
      onClose();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  async function wechatMock() {
    setError(null);
    setLoading(true);
    try {
      const r = await fetch('/api/auth/wechat/mock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: 'demo_' + Date.now() }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || '登录失败');
      const meR = await fetch('/api/auth/me');
      const me = await meR.json();
      onLogin(me.user);
      onClose();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-border/60 rounded-lg shadow-2xl w-full max-w-md mx-4 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-semibold">登录问卦</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-2xl leading-none">×</button>
        </div>

        {step === 'choose' && (
          <div className="space-y-3">
            <Button onClick={wechatMock} disabled={loading} variant="outline" className="w-full" size="lg">
              <span className="text-base mr-2">💬</span> 微信扫码登录 <span className="text-[10px] text-muted-foreground ml-2">(Mock)</span>
            </Button>
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border/40" /></div>
              <div className="relative flex justify-center text-xs"><span className="bg-card px-2 text-muted-foreground">或</span></div>
            </div>
            <Button onClick={() => setStep('email')} variant="outline" className="w-full" size="lg">
              <span className="text-base mr-2">✉</span> 邮箱验证码登录
            </Button>
            <p className="text-xs text-muted-foreground text-center pt-2">
              登录后可保存起卦历史 · 解锁完整 AI 解读
            </p>
          </div>
        )}

        {step === 'email' && (
          <div className="space-y-3">
            <Label htmlFor="email" className="text-sm">邮箱地址</Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && requestOtp()}
            />
            <Button onClick={requestOtp} disabled={loading} className="w-full">
              {loading ? '发送中...' : '发送验证码'}
            </Button>
            <button onClick={() => setStep('choose')} className="text-xs text-muted-foreground hover:text-foreground">
              ← 返回
            </button>
          </div>
        )}

        {step === 'email-code' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              验证码已发送至 <span className="text-foreground">{email}</span>
            </p>
            {devCode && (
              <div className="text-xs bg-brand/10 border border-brand/30 rounded-md p-2 text-brand">
                🔧 开发模式验证码:<span className="font-mono font-bold ml-1">{devCode}</span>
              </div>
            )}
            <Label htmlFor="code" className="text-sm">6 位验证码</Label>
            <Input
              id="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              autoFocus
              className="text-center text-2xl font-mono tracking-widest"
              onKeyDown={(e) => e.key === 'Enter' && verifyOtp()}
            />
            <Button onClick={verifyOtp} disabled={loading || code.length !== 6} className="w-full">
              {loading ? '验证中...' : '登录'}
            </Button>
            <button onClick={() => { setStep('email'); setCode(''); setError(null); }} className="text-xs text-muted-foreground hover:text-foreground">
              ← 重新发送
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 text-sm text-destructive">{error}</div>
        )}
      </div>
    </div>
  );
}
