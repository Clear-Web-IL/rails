"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { serviceLabel } from "@/frontend/lib/names";
import { Status } from "@/frontend/components/ui";
import { feedbackMessage } from "@/frontend/lib/errors";
import { fetchServices } from "../api/services.api";
import type { Service } from "../types/service";

export function ServicesView() {
  const { t, language } = useLocale();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const catalog = await fetchServices();
        if (!cancelled) setServices(catalog.services);
      } catch (caught) {
        if (!cancelled) setError(feedbackMessage(caught, t, "error"));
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
        {services.map((service) => {
          const image = service.image?.trim() ?? "";
          const description = service.description?.trim() ?? "";
          const price = service.price ?? 0;
          const name = serviceLabel(service, language, t("service"));
          return (
            <article
              className="card service-profile"
              key={service.id}
              data-testid={"service-" + service.id}
            >
              {image ? (
                <img
                  className="service-profile-image"
                  data-testid={"service-image-preview-" + service.id}
                  src={image}
                  alt={name}
                />
              ) : null}
              <div className="stack">
                <h2>{name}</h2>
                <p className="muted">
                  {service.durationMinutes} {t("minutes")}
                </p>
                <p>
                  {t("price")}: <span className="ltr-isolate">{price}</span>
                </p>
                {description ? <p dir="auto">{description}</p> : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
