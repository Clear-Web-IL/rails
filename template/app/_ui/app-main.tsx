"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/ui/locale";
import { Status } from "@/ui/primitives";
import { useSession } from "@/ui/session";

export function AppMain({ children }: { children: ReactNode }) {
  const { ready, principal } = useSession();
  const { t } = useLocale();
  return (
    <main id="content">
      {ready && principal ? children : <Status kind="loading">{t("loading")}</Status>}
    </main>
  );
}
