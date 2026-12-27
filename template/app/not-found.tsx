"use client";

import Link from "next/link";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export default function NotFoundView() {
  const { t } = useLocale();
  return (
    <section className="card stack">
      <h1>{t("notFoundTitle")}</h1>
      <p>{t("notFoundLead")}</p>
      <Link href="/">{t("home")}</Link>
    </section>
  );
}
