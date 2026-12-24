"use client";

import Link from "next/link";
import { site } from "@/frontend/website/content/site";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function SiteFooter() {
  const { t, language } = useLocale();
  return (
    <footer className="site-footer">
      <div className="site-footer-column">
        <h2>{site.name}</h2>
        <p>{site.copy[language].tagline}</p>
      </div>
      <div className="site-footer-column">
        <h2>{t("contact")}</h2>
        <p className="ltr-isolate">{site.contact.phone}</p>
        <p className="ltr-isolate">{site.contact.email}</p>
        <p>{site.contact.address[language]}</p>
      </div>
      <div className="site-footer-column">
        <h2>{t("hours")}</h2>
        <p>{site.copy[language].hours}</p>
      </div>
      <nav className="site-footer-column" aria-label={t("legal")}>
        <h2>{t("legal")}</h2>
        <Link href="/privacy-policy">{t("privacyPolicy")}</Link>
        <Link href="/accessibility-statement">{t("accessibilityStatement")}</Link>
        <Link href="/terms-of-use">{t("termsOfUse")}</Link>
      </nav>
    </footer>
  );
}
