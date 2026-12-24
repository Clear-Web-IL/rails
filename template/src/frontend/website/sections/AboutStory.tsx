"use client";

import { site } from "@/frontend/website/content/site";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function AboutStory() {
  const { t, language } = useLocale();
  return (
    <section className="stack">
      <h2>{t("about")}</h2>
      <p>{site.copy[language].about}</p>
      <p className="muted">{site.copy[language].hours}</p>
    </section>
  );
}
