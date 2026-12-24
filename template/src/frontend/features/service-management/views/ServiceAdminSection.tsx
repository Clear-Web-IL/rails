"use client";

import { FormEvent } from "react";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { serviceLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { updateService } from "../api/services.api";
import type { Service } from "../types/service";

export function ServiceAdminSection({
  services,
  onSaved,
  onError,
}: {
  services: Service[];
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const { t, language } = useLocale();

  const saveService = async (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await updateService(id, {
        names: {
          en: String(form.get("name") ?? ""),
          he: String(form.get("nameHe") ?? ""),
        },
        durationMinutes: Number(form.get("durationMinutes")),
      });
      onSaved();
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("serviceSaveFailed"),
      );
    }
  };

  return (
    <>
      {services.map((service) => (
        <form
          className="card stack"
          key={service.id}
          data-testid={"service-form-" + service.id}
          onSubmit={(event) => saveService(event, service.id)}
        >
          <h2>{serviceLabel(service, language, t("service"))}</h2>
          <label>
            {t("nameEn")}
            <input
              name="name"
              data-testid={"service-name-" + service.id}
              defaultValue={service.names?.en ?? service.name}
            />
          </label>
          <label>
            {t("nameHe")}
            <input
              name="nameHe"
              data-testid={"service-name-he-" + service.id}
              defaultValue={service.names?.he ?? ""}
              dir="auto"
            />
          </label>
          <label>
            {t("durationMinutes")}
            <input
              name="durationMinutes"
              data-testid={"service-duration-" + service.id}
              type="number"
              min={1}
              defaultValue={service.durationMinutes}
            />
          </label>
          <button data-testid={"save-service-" + service.id} type="submit">
            {t("saveService")}
          </button>
        </form>
      ))}
    </>
  );
}
