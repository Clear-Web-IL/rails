"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/utils/api";
import { hasRoute } from "@/utils/contributions";
import { useLocale } from "@/ui/locale";
import { serviceLabel } from "@/utils/names";
import { Status } from "@/ui/primitives";
import type { Service } from "@/utils/types";

export default function ServicesPage() {
  const { t, language } = useLocale();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const catalog = await api<{ services: Service[] }>("/api/services", {
          token: null,
        });
        if (!cancelled) setServices(catalog.services);
      } catch {
        if (!cancelled) setError(t("error"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  return (
    <section className="stack">
      <h1>{t("services")}</h1>
      {loading ? <Status kind="loading">{t("loading")}</Status> : null}
      {error ? <Status kind="error">{error}</Status> : null}
      {!loading && !error && services.length === 0 ? (
        <Status kind="empty">{t("noServices")}</Status>
      ) : null}
      <div className="stack">
        {services.map((service) => (
          <article className="card" key={service.id} data-testid={"service-" + service.id}>
            <h2>{serviceLabel(service, language, t("service"))}</h2>
            <p className="muted">
              {service.durationMinutes} {t("minutes")}
            </p>
          </article>
        ))}
      </div>
      {hasRoute("/book") ? (
        <Link className="button" href="/sign-in">
          {t("bookCta")}
        </Link>
      ) : (
        <Status kind="empty">{t("noBooking")}</Status>
      )}
    </section>
  );
}
