"use client";

import { useEffect, useMemo, useState } from "react";
import { fill } from "@/content/messages";
import { api, ApiError } from "@/utils/api";
import { localizeApiError } from "@/utils/errors";
import { formatLocalTime, todayInZone } from "@/utils/format";
import { useLocale } from "@/ui/locale";
import { serviceLabel, workerLabel } from "@/utils/names";
import { useSession } from "@/ui/session";
import type { Appointment, Service, Slot, Worker } from "@/utils/types";

export default function BookPage() {
  const { principal, timeZone } = useSession();
  const { t, language } = useLocale();
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [serviceId, setServiceId] = useState("cut");
  const [workerId, setWorkerId] = useState("noa");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);
  const [bookingEnabled, setBookingEnabled] = useState(true);
  const today = todayInZone(timeZone);

  useEffect(() => {
    if (principal && principal.role !== "customer") return;
    let cancelled = false;
    (async () => {
      try {
        const catalog = await api<{ timeZone: string; services: Service[] }>(
          "/api/services",
          { token: null },
        );
        const staff = await api<{ workers: Worker[] }>("/api/workers", {
          token: null,
        });
        const settings = await api<{ bookingEnabled: boolean }>("/api/settings", {
          token: null,
        });
        if (cancelled) return;
        setServices(catalog.services);
        setWorkers(staff.workers);
        setBookingEnabled(settings.bookingEnabled);
        setServiceId(catalog.services[0]?.id ?? "cut");
        setWorkerId(staff.workers[0]?.id ?? "noa");
        setDate((current) => current || todayInZone(catalog.timeZone));
      } catch {
        if (!cancelled) setError(t("catalogFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  useEffect(() => {
    if (!serviceId || !workerId || !date) {
      setSlots([]);
      setSlot("");
      setSlotsLoading(false);
      return;
    }
    let cancelled = false;
    setSlotsLoading(true);
    setSlot("");
    setError("");
    (async () => {
      try {
        const result = await api<{ slots: Slot[] }>(
          "/api/availability?serviceId=" +
            encodeURIComponent(serviceId) +
            "&workerId=" +
            encodeURIComponent(workerId) +
            "&date=" +
            encodeURIComponent(date),
          { token: null },
        );
        if (!cancelled) setSlots(result.slots);
      } catch {
        if (!cancelled) {
          setSlots([]);
          setError(t("timesFailed"));
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, serviceId, workerId, t]);

  const selectedService = useMemo(
    () => services.find((service) => service.id === serviceId),
    [serviceId, services],
  );
  const selectedWorker = workers.find((worker) => worker.id === confirmed?.workerId);

  if (!principal) return <p className="muted">{t("signInToBook")}</p>;
  if (principal.role !== "customer") {
    return <p className="error">{t("customersOnlyBook")}</p>;
  }
  if (loading) return <p className="muted">{t("loadingServices")}</p>;
  if (!bookingEnabled) {
    return (
      <p className="error" data-testid="booking-disabled">
        {t("bookingDisabled")}
      </p>
    );
  }

  const refreshSlots = async () => {
    if (!date) {
      setSlots([]);
      setSlot("");
      return;
    }
    const result = await api<{ slots: Slot[] }>(
      "/api/availability?serviceId=" +
        encodeURIComponent(serviceId) +
        "&workerId=" +
        encodeURIComponent(workerId) +
        "&date=" +
        encodeURIComponent(date),
      { token: null },
    );
    setSlots(result.slots);
    setSlot("");
  };

  const confirm = async () => {
    if (!slot || pending) return;
    setPending(true);
    setError("");
    setConfirmed(null);
    try {
      const appointment = await api<Appointment>("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ start: slot, serviceId, workerId }),
      });
      setConfirmed(appointment);
      await refreshSlots();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError(t("slotTaken"));
        await refreshSlots();
      } else if (caught instanceof ApiError) {
        setError(localizeApiError(caught.message, t));
        if (caught.status === 400) await refreshSlots();
      } else {
        setError(t("bookFailed"));
      }
    } finally {
      setPending(false);
    }
  };

  const emptyMessage =
    date === today
      ? fill(t("noFutureToday"), {
          service: serviceLabel(selectedService, language, t("service")),
        })
      : fill(t("noAvailability"), {
          service: serviceLabel(selectedService, language, t("service")),
        });

  return (
    <section className="stack">
      <h1>{t("bookTitle")}</h1>
      <p className="muted">{fill(t("bookLead"), { timeZone })}</p>
      <div className="card row">
        <label>
          {t("service")}
          <select
            data-testid="service-select"
            value={serviceId}
            onChange={(event) => setServiceId(event.target.value)}
          >
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {serviceLabel(service, language, t("service"))} (
                {service.durationMinutes} {t("minutes")})
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("worker")}
          <select
            data-testid="worker-select"
            value={workerId}
            onChange={(event) => setWorkerId(event.target.value)}
          >
            {workers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {workerLabel(worker, language, t("unknownWorker"))}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("date")}
          <input
            data-testid="date-input"
            type="date"
            min={today}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      </div>
      <div className="card stack">
        <h2>{t("availableTimes")}</h2>
        {slotsLoading ? <p className="muted">{t("loadingTimes")}</p> : null}
        {date && !slotsLoading && slots.length === 0 ? (
          <p data-testid="no-availability" className="muted">
            {emptyMessage}
          </p>
        ) : null}
        <div className="slots">
          {slots.map((item) => (
            <button
              key={item.start}
              type="button"
              className="secondary"
              data-testid={"slot-" + item.start}
              aria-pressed={slot === item.start}
              onClick={() => setSlot(item.start)}
            >
              {formatLocalTime(item.start, timeZone, language)}
            </button>
          ))}
        </div>
        <button
          data-testid="confirm-booking"
          disabled={!slot || pending}
          type="button"
          onClick={confirm}
        >
          {pending ? t("bookingPending") : t("confirmAppointment")}
        </button>
      </div>
      {error ? (
        <p className="error" data-testid="booking-error">
          {error}
        </p>
      ) : null}
      {confirmed ? (
        <p className="ok" data-testid="booking-confirmed">
          {fill(t("bookedNotice"), {
            start: formatLocalTime(confirmed.start, timeZone, language),
            end: formatLocalTime(confirmed.end, timeZone, language),
            worker: workerLabel(selectedWorker, language, t("unknownWorker")),
          })}
        </p>
      ) : null}
    </section>
  );
}
