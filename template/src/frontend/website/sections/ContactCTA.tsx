"use client";

import Link from "next/link";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function ContactCTA() {
  const { t } = useLocale();
  return (
    <section className="stack">
      <h2>{t("contact")}</h2>
      <p>{t("contactLead")}</p>
      <Link className="button" href="/contact">
        {t("contact")}
      </Link>
    </section>
  );
}
