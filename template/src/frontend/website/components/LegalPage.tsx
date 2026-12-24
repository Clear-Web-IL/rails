"use client";

import { useLocale } from "@/frontend/providers/LocaleProvider";
import { site } from "@/frontend/website/content/site";
import type { MessageKey } from "@/frontend/i18n/config";

export function LegalPage({
  title,
  document,
}: {
  title: MessageKey;
  document: "privacy" | "accessibility" | "terms";
}) {
  const { t, language } = useLocale();
  return (
    <section className="stack">
      <h1>{t(title)}</h1>
      <p>{site.legal[language][document]}</p>
    </section>
  );
}
