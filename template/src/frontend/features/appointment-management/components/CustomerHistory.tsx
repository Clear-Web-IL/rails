"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { formatLocal } from "@/frontend/lib/format";
import { serviceLabel, workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { fetchServices } from "@/frontend/features/service-management/public";
import { fetchWorkers } from "@/frontend/features/worker-management/public";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";
import { fetchAppointments } from "../api/appointments.api";
import type { Appointment } from "../types/appointment";

export function CustomerHistory({ customerId }: { customerId: string }) {
  const { timeZone } = useSession();
  const { t, language } = useLocale();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [list, catalog, staff] = await Promise.all([
          fetchAppointments(),
          fetchServices(),
          fetchWorkers(),
        ]);
        if (cancelled) return;
        setAppointments(
          list.appointments.filter((item) => item.ownerId === customerId),
        );
        setServices(catalog.services);
        setWorkers(staff.workers);
        setError("");
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? localizeApiError(caught, t)
              : t("customerHistoryFailed"),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customerId, t]);

  const now = Date.now();
  const past = appointments.filter(
    (item) => item.status === "booked" && Date.parse(item.start) < now,
  );
  const upcoming = appointments.filter(
    (item) => item.status === "booked" && Date.parse(item.start) >= now,
  );
  const cancelled = appointments.filter((item) => item.status === "cancelled");
  const pastCharges = past.reduce((sum, item) => {
    const service = services.find((entry) => entry.id === item.serviceId);
    return sum + (service?.price ?? 0);
  }, 0);

  return (
    <div className="stack">
      <div className="customer-stats" data-testid="customer-stats">
        <p>
          {t("pastAppointments")}: {past.length}
        </p>
        <p>
          {t("upcomingAppointments")}: {upcoming.length}
        </p>
        <p>
          {t("cancelledAppointments")}: {cancelled.length}
        </p>
        <p>
          {t("pastCharges")}: <span className="ltr-isolate">{pastCharges}</span>
        </p>
      </div>
      <div data-testid="customer-appointments">
        {error ? <p className="error">{error}</p> : null}
        {appointments.length === 0 ? (
          <p className="muted">{t("noCustomerAppointments")}</p>
        ) : (
          <ul className="stack">
            {appointments.map((appointment) => (
              <li key={appointment.id}>
                {formatLocal(appointment.start, timeZone, language)} ·{" "}
                {serviceLabel(
                  services.find((item) => item.id === appointment.serviceId),
                  language,
                  t("service"),
                )}{" "}
                {t("with")}{" "}
                {workerLabel(
                  workers.find((item) => item.id === appointment.workerId),
                  language,
                  t("unknownWorker"),
                )}{" "}
                · {appointment.status === "cancelled" ? t("cancelled") : t("booked")}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
