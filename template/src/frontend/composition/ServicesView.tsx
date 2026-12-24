"use client";

import Link from "next/link";
import { ServicesView } from "@/frontend/features/service-management/public";
import { hasRoute } from "./contributions";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { Status } from "@/frontend/components/ui";

export function ComposedServicesView() {
  const { t } = useLocale();
  return (
    <>
      <ServicesView />
      {hasRoute("/book") ? (
        <Link className="button" href="/sign-in">
          {t("bookCta")}
        </Link>
      ) : (
        <Status kind="empty">{t("noBooking")}</Status>
      )}
    </>
  );
}
