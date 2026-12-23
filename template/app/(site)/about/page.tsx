"use client";

import { site } from "@/content/site";
import { useLocale } from "@/ui/locale";

export default function AboutPage() {
  const { t, language } = useLocale();
  return (
    <section className="stack">
      <h1>{t("about")}</h1>
      <p>{site.copy[language].about}</p>
      <p className="muted">{site.copy[language].hours}</p>
    </section>
  );
}
