"use client";

import { useLocale } from "@/frontend/providers/LocaleProvider";

export default function ErrorView({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLocale();
  return (
    <section className="card stack">
      <h1>{t("renderFailed")}</h1>
      <button type="button" onClick={reset}>
        {t("tryAgain")}
      </button>
    </section>
  );
}
