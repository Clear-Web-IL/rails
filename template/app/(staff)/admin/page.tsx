"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "@/utils/api";
import { localizeApiError } from "@/utils/errors";
import { minutesToTime, timeToMinutes, weekdayName } from "@/utils/format";
import { useLocale } from "@/ui/locale";
import { serviceLabel, workerLabel } from "@/utils/names";
import { useSession } from "@/ui/session";
import type { Hours, Service, Worker } from "@/utils/types";

type CapabilitySettings = {
  bookingEnabled: boolean;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  workerMode: "single" | "multiple";
};

export default function AdminPage() {
  const { principal } = useSession();
  const { t, language } = useLocale();
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [denied, setDenied] = useState(false);
  const [settings, setSettings] = useState<CapabilitySettings | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const catalog = await api<{ services: Service[] }>("/api/services", {
        token: null,
      });
      const staff = await api<{ workers: Worker[] }>("/api/workers", {
        token: null,
      });
      setServices(catalog.services);
      setWorkers(staff.workers);
      try {
        const current = await api<CapabilitySettings>("/api/settings", {
          token: null,
        });
        setSettings(current);
      } catch {
        setSettings(null);
      }
    } catch {
      setError(t("settingsFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!principal) return;
    if (principal.role !== "administrator") {
      setDenied(true);
      setLoading(false);
      return;
    }
    void load();
  }, [principal]);

  const saveService = async (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setNotice("");
    try {
      await api("/api/services/" + id, {
        method: "PATCH",
        body: JSON.stringify({
          names: {
            en: String(form.get("name") ?? ""),
            he: String(form.get("nameHe") ?? ""),
          },
          durationMinutes: Number(form.get("durationMinutes")),
        }),
      });
      setNotice(t("serviceUpdated"));
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("serviceSaveFailed"),
      );
    }
  };

  const saveWorker = async (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setNotice("");
    try {
      await api("/api/workers/" + id, {
        method: "PATCH",
        body: JSON.stringify({
          names: {
            en: String(form.get("name") ?? ""),
            he: String(form.get("nameHe") ?? ""),
          },
        }),
      });
      setNotice(t("workerUpdated"));
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("workerSaveFailed"),
      );
    }
  };

  const saveHours = async (event: FormEvent<HTMLFormElement>, worker: Worker) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const hours: Hours[] = [];
    for (const weekday of [1, 2, 3, 4, 5, 6, 7]) {
      const start = String(form.get("start-" + weekday) ?? "");
      const end = String(form.get("end-" + weekday) ?? "");
      if (!start || !end) continue;
      hours.push({
        weekday,
        startMinute: timeToMinutes(start),
        endMinute: timeToMinutes(end),
      });
    }
    setError("");
    setNotice("");
    try {
      await api("/api/workers/" + worker.id + "/hours", {
        method: "PUT",
        body: JSON.stringify({ hours }),
      });
      setNotice(t("hoursUpdated"));
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("hoursSaveFailed"),
      );
    }
  };

  if (!principal) return <p className="muted">{t("signInToSettings")}</p>;
  if (denied || principal.role !== "administrator") {
    return (
      <p className="error" data-testid="admin-denied">
        {t("adminDenied")}
      </p>
    );
  }
  if (loading) return <p className="muted">{t("loadingSettings")}</p>;

  return (
    <section className="stack">
      <h1>{t("settingsTitle")}</h1>
      <p className="muted">{t("settingsLead")}</p>
      {error ? (
        <p className="error" data-testid="admin-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="ok" data-testid="admin-notice">
          {notice}
        </p>
      ) : null}
      {settings ? (
        <form
          className="card stack"
          data-testid="capability-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setError("");
            setNotice("");
            try {
              const next = await api<CapabilitySettings>("/api/settings", {
                method: "PATCH",
                body: JSON.stringify({
                  bookingEnabled: form.get("bookingEnabled") === "on",
                  cancellationEnabled: form.get("cancellationEnabled") === "on",
                  rescheduleEnabled: form.get("rescheduleEnabled") === "on",
                  changeCutoffMinutes: Number(form.get("changeCutoffMinutes")),
                  workerMode: String(form.get("workerMode")),
                }),
              });
              setSettings(next);
              setNotice(t("capabilitiesUpdated"));
              await load();
            } catch (caught) {
              setError(
                caught instanceof ApiError
                  ? localizeApiError(caught.message, t)
                  : t("capabilitiesSaveFailed"),
              );
            }
          }}
        >
          <h2>{t("capabilities")}</h2>
          <label>
            <input
              type="checkbox"
              name="bookingEnabled"
              data-testid="setting-booking"
              defaultChecked={settings.bookingEnabled}
            />
            {t("bookingEnabled")}
          </label>
          <label>
            <input
              type="checkbox"
              name="cancellationEnabled"
              data-testid="setting-cancellation"
              defaultChecked={settings.cancellationEnabled}
            />
            {t("cancellationEnabled")}
          </label>
          <label>
            <input
              type="checkbox"
              name="rescheduleEnabled"
              data-testid="setting-reschedule"
              defaultChecked={settings.rescheduleEnabled}
            />
            {t("rescheduleEnabled")}
          </label>
          <label>
            {t("cutoffMinutes")}
            <input
              type="number"
              min={0}
              name="changeCutoffMinutes"
              data-testid="setting-cutoff"
              defaultValue={settings.changeCutoffMinutes}
            />
          </label>
          <label>
            {t("workerMode")}
            <select
              name="workerMode"
              data-testid="setting-worker-mode"
              defaultValue={settings.workerMode}
            >
              <option value="multiple">{t("multipleWorkers")}</option>
              <option value="single">{t("singleWorker")}</option>
            </select>
          </label>
          <button data-testid="save-capabilities" type="submit">
            {t("saveCapabilities")}
          </button>
        </form>
      ) : null}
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
      {workers.map((worker) => (
        <form
          className="card stack"
          key={"names-" + worker.id}
          data-testid={"worker-form-" + worker.id}
          onSubmit={(event) => saveWorker(event, worker.id)}
        >
          <h2>{workerLabel(worker, language, t("worker"))}</h2>
          <label>
            {t("nameEn")}
            <input
              name="name"
              data-testid={"worker-name-" + worker.id}
              defaultValue={worker.names?.en ?? worker.name}
            />
          </label>
          <label>
            {t("nameHe")}
            <input
              name="nameHe"
              data-testid={"worker-name-he-" + worker.id}
              defaultValue={worker.names?.he ?? ""}
              dir="auto"
            />
          </label>
          <button data-testid={"save-worker-" + worker.id} type="submit">
            {t("saveWorker")}
          </button>
        </form>
      ))}
      {workers.map((worker) => (
        <form
          className="card stack"
          key={worker.id}
          data-testid={"hours-form-" + worker.id}
          onSubmit={(event) => saveHours(event, worker)}
        >
          <h2>
            {workerLabel(worker, language, t("worker"))} {t("hoursSuffix")}
          </h2>
          {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
            const current = worker.hours.find((item) => item.weekday === weekday);
            return (
              <div className="row" key={weekday}>
                <span>{weekdayName(weekday, language)}</span>
                <label>
                  {t("start")}
                  <input
                    type="time"
                    name={"start-" + weekday}
                    data-testid={worker.id + "-start-" + weekday}
                    defaultValue={
                      current ? minutesToTime(current.startMinute) : ""
                    }
                  />
                </label>
                <label>
                  {t("end")}
                  <input
                    type="time"
                    name={"end-" + weekday}
                    data-testid={worker.id + "-end-" + weekday}
                    defaultValue={current ? minutesToTime(current.endMinute) : ""}
                  />
                </label>
              </div>
            );
          })}
          <button data-testid={"save-hours-" + worker.id} type="submit">
            {t("saveHours")}
          </button>
        </form>
      ))}
    </section>
  );
}
