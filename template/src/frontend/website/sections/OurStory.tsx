"use client";

import { site } from "@/frontend/website/content/site";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function OurStory() {
  const { t, language } = useLocale();
  return (
    <section className="stack">
      <h2>{t("ourStory")}</h2>
      <p>{site.copy[language].about}</p>
    </section>
  );
}
