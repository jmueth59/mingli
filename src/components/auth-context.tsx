"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface SessionUser {
  id: string;
  email: string | null;
  nickname: string | null;
  avatarUrl: string | null;
  provider?: "email" | "wechat" | "google" | "apple";
  referralCode?: string | null;
}

interface AuthState {
  user: SessionUser | null;
  loading: boolean;
  login: (user: SessionUser) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const r = await fetch("/api/auth/me", { cache: "no-store" });
      if (!r.ok) throw new Error(`Session refresh failed (${r.status})`);
      const data = await r.json();
      setUser(data.user || null);
    } catch (error) {
      console.error("[auth] session refresh failed:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login: (u) => setUser(u),
        logout: async () => {
          const response = await fetch("/api/auth/logout", { method: "POST" });
          if (!response.ok) throw new Error(`Logout failed (${response.status})`);
          setUser(null);
        },
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
