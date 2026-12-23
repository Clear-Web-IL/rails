"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, readToken, writeToken } from "@/utils/api";
import type { Principal } from "@/utils/types";

type SessionState = {
  ready: boolean;
  principal: Principal | null;
  timeZone: string;
  signIn: (token: string) => Promise<Principal>;
  signOut: () => void;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [principal, setPrincipal] = useState<Principal | null>(null);
  const [timeZone, setTimeZone] = useState("Asia/Jerusalem");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const catalog = await api<{ timeZone: string }>("/api/services", {
          token: null,
        });
        if (!cancelled) setTimeZone(catalog.timeZone);
        const token = readToken();
        if (!token) return;
        const next = await api<Principal>("/api/session", { token });
        if (!cancelled) setPrincipal(next);
      } catch {
        writeToken(null);
        if (!cancelled) setPrincipal(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      ready,
      principal,
      timeZone,
      signIn: async (token: string) => {
        const next = await api<Principal>("/api/session", { token });
        writeToken(token);
        setPrincipal(next);
        return next;
      },
      signOut: () => {
        const token = readToken();
        if (token) {
          void api("/api/auth/sign-out", { method: "POST", token }).catch(
            () => undefined,
          );
        }
        writeToken(null);
        setPrincipal(null);
      },
    }),
    [principal, ready, timeZone],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("SessionProvider is required");
  return value;
}
