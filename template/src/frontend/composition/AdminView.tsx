"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import {
  CapabilitySettingsSection,
  fetchSettings,
  type CapabilitySettings,
} from "@/frontend/features/appointment-management/public";
import { ServiceAdminSection, fetchServices } from "@/frontend/features/service-management/public";
import { WorkerAdminSection, fetchWorkers } from "@/frontend/features/worker-management/public";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";

export function AdminView() {
  const { principal } = useSession();
  const { t } = useLocale();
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
      const catalog = await fetchServices();
      const staff = await fetchWorkers();
      setServices(catalog.services);
      setWorkers(staff.workers);
      try {
        setSettings(await fetchSettings());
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
        <CapabilitySettingsSection
          settings={settings}
          onSaved={(next) => {
            setSettings(next);
            setNotice(t("capabilitiesUpdated"));
            setError("");
            void load();
          }}
          onError={(message) => {
            setError(message);
            setNotice("");
          }}
        />
      ) : null}
      <ServiceAdminSection
        services={services}
        onSaved={() => {
          setNotice(t("serviceUpdated"));
          setError("");
          void load();
        }}
        onError={(message) => {
          setError(message);
          setNotice("");
        }}
      />
      <WorkerAdminSection
        workers={workers}
        onSaved={(kind) => {
          setNotice(kind === "hours" ? t("hoursUpdated") : t("workerUpdated"));
          setError("");
          void load();
        }}
        onError={(message) => {
          setError(message);
          setNotice("");
        }}
      />
    </section>
  );
}
