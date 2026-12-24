"use client";

import { site } from "@/frontend/website/content/site";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function AboutHero() {
  const { t, language } = useLocale();
  return (
    <section className="hero stack">
      <p className="eyebrow">{site.name}</p>
      <h1>{t("about")}</h1>
      <p className="muted">{site.copy[language].tagline}</p>
    </section>
  );
}
