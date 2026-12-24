"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { Status } from "@/frontend/components/ui";
import { useSession } from "@/frontend/providers/SessionProvider";

export function AppMain({
  children,
  allowAnonymous = false,
}: {
  children: ReactNode;
  allowAnonymous?: boolean;
}) {
  const { ready, principal } = useSession();
  const { t } = useLocale();
  return (
    <main id="content">
      {ready && (principal || allowAnonymous) ? (
        children
      ) : (
        <Status kind="loading">{t("loading")}</Status>
      )}
    </main>
  );
}
