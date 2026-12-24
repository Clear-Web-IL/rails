"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";

export function SessionActions() {
  const { principal, signOut } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  if (!principal) {
    return <span className="muted">{t("demo")}</span>;
  }
  return (
    <button
      className="secondary"
      type="button"
      onClick={() => {
        signOut();
        router.replace("/sign-in");
      }}
    >
      {t("signOut")}
    </button>
  );
}
