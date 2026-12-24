"use client";

import Link from "next/link";
import { site } from "@/frontend/website/content/site";
import { hasRoute } from "@/frontend/composition/public";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function HomeHero() {
  const { t, language } = useLocale();
  return (
    <section className="hero stack">
      <p className="eyebrow">{site.name}</p>
      <h1>{site.copy[language].tagline}</h1>
      <p className="muted">{site.copy[language].hours}</p>
      <div className="row">
        {hasRoute("/book") ? (
          <Link className="button" href="/sign-in" data-testid="home-book">
            {t("bookCta")}
          </Link>
        ) : (
          <p className="muted">{t("noBooking")}</p>
        )}
        {hasRoute("/services") ? (
          <Link className="button secondary" href="/services">
            {t("viewServices")}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
