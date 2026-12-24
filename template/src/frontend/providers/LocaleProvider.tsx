"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { messages, type MessageKey } from "@/frontend/i18n/config";
import type { SiteLanguage } from "@/frontend/config/site";

type LocaleState = {
  language: SiteLanguage;
  dir: "ltr" | "rtl";
  t: (key: MessageKey) => string;
  setLanguage: (language: SiteLanguage) => void;
};

const LocaleContext = createContext<LocaleState | null>(null);

export function LocaleProvider({
  language,
  children,
}: {
  language: SiteLanguage;
  children: ReactNode;
}) {
  const [current, setCurrent] = useState(language);
  const value = useMemo<LocaleState>(
    () => ({
      language: current,
      dir: current === "he" ? "rtl" : "ltr",
      t: (key) => messages[current][key],
      setLanguage: (next) => {
        document.cookie = "rails-lang=" + next + "; path=/; max-age=31536000";
        document.documentElement.lang = next;
        document.documentElement.dir = next === "he" ? "rtl" : "ltr";
        setCurrent(next);
      },
    }),
    [current],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("LocaleProvider is required.");
  return value;
}
