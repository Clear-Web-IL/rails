"use client";

import { serviceLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Service } from "../types/service";

export function ServiceProfile({ service }: { service: Service }) {
  const { t, language } = useLocale();
  const price = service.price ?? 0;
  const image = service.image?.trim() ?? "";
  const description = service.description?.trim() ?? "";
  if (!price && !image && !description) return null;
  const name = serviceLabel(service, language, t("service"));
  return (
    <article
      className="card service-profile"
      data-testid={"service-profile-" + service.id}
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
        {price ? (
          <p>
            {t("price")}: <span className="ltr-isolate">{price}</span>
          </p>
        ) : null}
        {description ? <p dir="auto">{description}</p> : null}
      </div>
    </article>
  );
}
