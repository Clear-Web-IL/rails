"use client";

import { site } from "@/frontend/website/content/site";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function OurValues() {
  const { t, language } = useLocale();
  return (
    <section className="stack">
      <h2>{t("hours")}</h2>
      <p>{site.copy[language].hours}</p>
    </section>
  );
}
