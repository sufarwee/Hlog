// สถานะระดับแอป: onboarding + ค่าตั้งต้น + สถานะ login · เก็บในเครื่อง (kv) — ใช้ได้โดยไม่ต้อง login
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as Localization from "expo-localization";
import {
  initialOnboarding, onboardingNext, defaultSetup,
  type OnboardingEvent, type OnboardingState, type SetupChoices, type LoginMethod,
} from "@hlog/core";
import { kvGet, kvSet } from "@/lib/kv";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";

interface AppCtx {
  ready: boolean;
  onboarding: OnboardingState;
  advance: (e: OnboardingEvent) => void;
  setup: SetupChoices;
  saveSetup: (s: SetupChoices) => Promise<void>;
  region: string | undefined;
  lastLogin: LoginMethod | null;
  rememberLogin: (m: LoginMethod) => void;
  user: { id: string; name: string; email?: string | null; image?: string | null } | null;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
}
const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const region = Localization.getLocales()[0]?.regionCode ?? undefined;
  const [ready, setReady] = useState(false);
  const [onboarding, setOnboarding] = useState<OnboardingState>(initialOnboarding);
  const [setup, setSetup] = useState<SetupChoices>(defaultSetup(region));
  const [lastLogin, setLastLogin] = useState<LoginMethod | null>(null);
  const session = authClient.useSession();

  useEffect(() => {
    (async () => {
      setOnboarding(await kvGet("onboarding", initialOnboarding));
      setSetup(await kvGet("setup", defaultSetup(region)));
      setLastLogin(await kvGet<LoginMethod | null>("lastLogin", null));
      setReady(true);
    })();
  }, [region]);

  const advance = useCallback((e: OnboardingEvent) => {
    setOnboarding((s) => { const n = onboardingNext(s, e); void kvSet("onboarding", n); return n; });
  }, []);

  const saveSetup = useCallback(async (s: SetupChoices) => {
    setSetup(s); await kvSet("setup", s);
    // ถ้า login อยู่ → เก็บขึ้นบัญชีด้วย (LWW ด้วย updatedAt) ไม่ได้ก็ไม่เป็นไร ค่าอยู่ในเครื่องแล้ว
    await apiFetch("/me/profile", { method: "PUT", body: JSON.stringify({
      localLang: s.localLang, openMode: s.openMode, theme: s.theme, updatedAt: Date.now() }) });
  }, []);

  const value: AppCtx = {
    ready, onboarding, advance, setup, saveSetup, region, lastLogin,
    rememberLogin: (m) => { setLastLogin(m); void kvSet("lastLogin", m); },
    user: session.data?.user ? { id: session.data.user.id, name: session.data.user.name, email: session.data.user.email, image: session.data.user.image } : null,
    signOut: async () => { await authClient.signOut(); },
    deleteAccount: async () => {
      const r = await apiFetch("/me", { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) });
      if (!r?.ok) return false;
      await authClient.signOut();
      return true;
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp ต้องอยู่ใต้ AppProvider");
  return c;
}
