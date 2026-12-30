"use client";

import { FormEvent, useState } from "react";
import { Modal, Tabs } from "@/frontend/components/ui";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { serviceLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { createService, deleteService, updateService } from "../api/services.api";
import { ServiceProfileFields } from "../components/ServiceProfileFields";
import type { Service } from "../types/service";

function readPrice(form: FormData): number {
  const raw = String(form.get("price") ?? "").trim();
  return raw === "" ? 0 : Number(raw);
}

export function ServiceAdminSection({
  services,
  onSaved,
  onError,
}: {
  services: Service[];
  onSaved: (kind: "created" | "updated" | "removed", id?: string) => void;
  onError: (message: string) => void;
}) {
  const { t, language } = useLocale();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Service | null>(null);
  const [selected, setSelected] = useState(services[0]?.id ?? "");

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
        price: readPrice(form),
        image: String(form.get("image") ?? ""),
        description: String(form.get("description") ?? ""),
      });
      onSaved("updated");
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("serviceSaveFailed"),
      );
    }
  };

  const addService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const created = await createService({
        names: {
          en: String(form.get("name") ?? ""),
          he: String(form.get("nameHe") ?? ""),
        },
        durationMinutes: Number(form.get("durationMinutes")),
        price: readPrice(form),
        image: String(form.get("image") ?? ""),
        description: String(form.get("description") ?? ""),
      });
      setAdding(false);
      setSelected(created.id);
      onSaved("created", created.id);
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("serviceSaveFailed"),
      );
    }
  };

  const removeService = async () => {
    if (!removing) return;
    try {
      await deleteService(removing.id);
      const remaining = services.filter((service) => service.id !== removing.id);
      setSelected(remaining[0]?.id ?? "");
      setRemoving(null);
      onSaved("removed");
    } catch (caught) {
      setRemoving(null);
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("serviceRemoveFailed"),
      );
    }
  };

  return (
    <>
      <Tabs
        label={t("services")}
        tab={selected}
        onChange={setSelected}
        action={
          <button
            type="button"
            className="icon-button"
            data-testid="add-service"
            aria-label={t("addService")}
            onClick={() => setAdding(true)}
          >
            +
          </button>
        }
        tabs={services.map((service) => ({
          id: service.id,
          label: serviceLabel(service, language, t("service")),
          panel: (
            <form
              className="card stack"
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
              <ServiceProfileFields
                service={service}
                idPrefix={"service-" + service.id}
                onImageError={onError}
              />
              <button data-testid={"save-service-" + service.id} type="submit">
                {t("saveService")}
              </button>
              <button
                type="button"
                data-testid={"remove-service-" + service.id}
                onClick={() => setRemoving(service)}
              >
                {t("removeService")}
              </button>
            </form>
          ),
        }))}
      />
      <Modal
        open={adding}
        title={t("addServiceTitle")}
        closeLabel={t("close")}
        onClose={() => setAdding(false)}
        testId="add-service-modal"
      >
        <form className="stack" onSubmit={addService}>
          <label>
            {t("nameEn")}
            <input name="name" data-testid="new-service-name" required />
          </label>
          <label>
            {t("nameHe")}
            <input name="nameHe" data-testid="new-service-name-he" dir="auto" />
          </label>
          <label>
            {t("durationMinutes")}
            <input
              name="durationMinutes"
              data-testid="new-service-duration"
              type="number"
              min={1}
              required
            />
          </label>
          <ServiceProfileFields
            idPrefix="new-service"
            onImageError={onError}
          />
          <button data-testid="create-service" type="submit">
            {t("addService")}
          </button>
        </form>
      </Modal>
      <Modal
        open={removing !== null}
        title={t("removeService")}
        closeLabel={t("close")}
        onClose={() => setRemoving(null)}
        testId="remove-service-modal"
      >
        <div className="stack">
          <p>{t("confirmRemoveService")}</p>
          <button data-testid="confirm-remove-service" type="button" onClick={removeService}>
            {t("removeService")}
          </button>
        </div>
      </Modal>
    </>
  );
}
