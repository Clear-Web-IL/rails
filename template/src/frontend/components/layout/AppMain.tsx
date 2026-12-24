"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { Status } from "@/frontend/components/ui";
import { useSession } from "@/frontend/providers/SessionProvider";

export function AppMain({ children }: { children: ReactNode }) {
  const { ready, principal } = useSession();
  const { t } = useLocale();
  return (
    <main id="content">
      {ready && principal ? children : <Status kind="loading">{t("loading")}</Status>}
    </main>
  );
}
