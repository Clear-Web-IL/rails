"use client";

import { useEffect, useRef, useState } from "react";
import { fill } from "@/content/messages";
import { api, ApiError } from "@/utils/api";
import { localizeApiError } from "@/utils/errors";
import { changeStillOpen, useNow } from "@/utils/cutoff";
import { dateInZone, formatLocal, todayInZone } from "@/utils/format";
import { useLocale } from "@/ui/locale";
import { serviceLabel, workerLabel } from "@/utils/names";
import { useSession } from "@/ui/session";
import type { Appointment, Service, Slot, Worker } from "@/utils/types";

export default function AppointmentsPage() {
  const { principal, timeZone } = useSession();
  const { t, language } = useLocale();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [movingId, setMovingId] = useState<string | null>(null);
  const [moveDate, setMoveDate] = useState(() => todayInZone(timeZone));
  const [moveSlots, setMoveSlots] = useState<Slot[]>([]);
  const [moveStart, setMoveStart] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [cancellationEnabled, setCancellationEnabled] = useState(true);
  const [rescheduleEnabled, setRescheduleEnabled] = useState(true);
  const [changeCutoffMinutes, setChangeCutoffMinutes] = useState(0);
  const moveRequest = useRef(0);
  const today = todayInZone(timeZone);
  const now = useNow();

  const clearMove = () => {
    moveRequest.current += 1;
    setMovingId(null);
    setMoveSlots([]);
    setMoveStart("");
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [mine, catalog, staff, settings] = await Promise.all([
        api<{ appointments: Appointment[] }>("/api/appointments"),
        api<{ services: Service[] }>("/api/services", { token: null }),
        api<{ workers: Worker[] }>("/api/workers", { token: null }),
        api<{
          cancellationEnabled: boolean;
          rescheduleEnabled: boolean;
          changeCutoffMinutes: number;
        }>("/api/settings", { token: null }),
      ]);
      setAppointments(mine.appointments);
      setServices(catalog.services);
      setWorkers(staff.workers);
      setCancellationEnabled(settings.cancellationEnabled);
      setRescheduleEnabled(settings.rescheduleEnabled);
      setChangeCutoffMinutes(settings.changeCutoffMinutes);
      setMovingId((current) => {
        if (!current) return current;
        const appointment = mine.appointments.find((item) => item.id === current);
        if (!appointment || appointment.status !== "booked") {
          moveRequest.current += 1;
          setMoveSlots([]);
          setMoveStart("");
          return null;
        }
        return current;
      });
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("appointmentsFailed"),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (principal?.role === "customer") void load();
    else clearMove();
  }, [principal]);

  useEffect(() => {
    if (!movingId) return;
    const current = appointments.find((item) => item.id === movingId);
    if (
      current &&
      !changeStillOpen(current.start, changeCutoffMinutes, now)
    ) {
      clearMove();
    }
  }, [appointments, changeCutoffMinutes, movingId, now]);

  const serviceName = (id: string) =>
    serviceLabel(
      services.find((service) => service.id === id),
      language,
      id,
    );
  const workerName = (id: string) =>
    workerLabel(
      workers.find((worker) => worker.id === id),
      language,
      t("unknownWorker"),
    );

  const cancel = async (id: string) => {
    if (pendingId) return;
    if (!window.confirm(t("confirmCancel"))) return;
    setPendingId(id);
    setNotice("");
    setError("");
    try {
      await api("/api/appointments/" + id + "/cancel", { method: "POST" });
      if (movingId === id) clearMove();
      setNotice(t("cancelledNotice"));
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("cancelFailed"),
      );
    } finally {
      setPendingId(null);
    }
  };

  const loadMoveSlots = async (appointment: Appointment, date: string) => {
    const requestId = ++moveRequest.current;
    setMoveDate(date);
    setMoveStart("");
    if (!date) {
      setMoveSlots([]);
      return;
    }
    const result = await api<{ slots: Slot[] }>(
      "/api/availability?serviceId=" +
        encodeURIComponent(appointment.serviceId) +
        "&workerId=" +
        encodeURIComponent(appointment.workerId) +
        "&date=" +
        encodeURIComponent(date) +
        "&excludeAppointmentId=" +
        encodeURIComponent(appointment.id),
    );
    if (requestId !== moveRequest.current) return;
    setMoveSlots(result.slots);
  };

  const openMove = async (appointment: Appointment) => {
    if (
      appointment.status !== "booked" ||
      pendingId ||
      !changeStillOpen(appointment.start, changeCutoffMinutes, now)
    ) {
      return;
    }
    setMovingId(appointment.id);
    setError("");
    const date = dateInZone(appointment.start, timeZone);
    const minDate = date < today ? today : date;
    try {
      await loadMoveSlots(appointment, minDate);
    } catch (caught) {
      if (movingId === appointment.id || movingId === null) {
        setMoveSlots([]);
        setError(
          caught instanceof ApiError
            ? localizeApiError(caught.message, t)
            : t("timesFailed"),
        );
      }
    }
  };

  const move = async (appointment: Appointment) => {
    if (!moveStart || pendingId || appointment.status !== "booked") return;
    setPendingId(appointment.id);
    setError("");
    setNotice("");
    try {
      await api("/api/appointments/" + appointment.id, {
        method: "PATCH",
        body: JSON.stringify({ start: moveStart }),
      });
      setNotice(t("movedNotice"));
      clearMove();
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("moveFailed"),
      );
    } finally {
      setPendingId(null);
    }
  };

  if (!principal) return <p className="muted">{t("signInToAppointments")}</p>;
  if (principal.role !== "customer") {
    return <p className="error">{t("customersOnlyAppointments")}</p>;
  }

  return (
    <section className="stack">
      <h1>{t("appointmentsTitle")}</h1>
      <p className="muted">{fill(t("appointmentsLead"), { timeZone })}</p>
      {loading ? <p className="muted">{t("loadingAppointments")}</p> : null}
      {error ? (
        <p className="error" data-testid="appointments-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="ok" data-testid="appointments-notice">
          {notice}
        </p>
      ) : null}
      {!loading && appointments.length === 0 ? (
        <p className="muted">{t("noAppointments")}</p>
      ) : null}
      <div className="stack">
        {appointments.map((appointment) => (
          <article
            className="card stack"
            key={appointment.id}
            data-testid={"appointment-" + appointment.id}
          >
            <strong>
              {serviceName(appointment.serviceId)} {t("with")}{" "}
              {workerName(appointment.workerId)}
            </strong>
            <span data-testid={"appointment-time-" + appointment.id}>
              {formatLocal(appointment.start, timeZone, language)}
            </span>
            <span data-testid={"appointment-status-" + appointment.id}>
              {appointment.status === "booked" ? t("booked") : t("cancelled")}
            </span>
            {appointment.status === "booked" ? (
              changeStillOpen(appointment.start, changeCutoffMinutes, now) ? (
                <div className="row">
                  {cancellationEnabled ? (
                    <button
                      type="button"
                      data-testid={"cancel-" + appointment.id}
                      disabled={pendingId === appointment.id}
                      onClick={() => cancel(appointment.id)}
                    >
                      {t("cancel")}
                    </button>
                  ) : null}
                  {rescheduleEnabled ? (
                    <button
                      className="secondary"
                      type="button"
                      data-testid={"reschedule-" + appointment.id}
                      disabled={pendingId === appointment.id}
                      onClick={() => openMove(appointment)}
                    >
                      {t("reschedule")}
                    </button>
                  ) : null}
                </div>
              ) : (
                <p
                  className="muted"
                  data-testid={"change-closed-" + appointment.id}
                >
                  {t("changeClosed")}
                </p>
              )
            ) : null}
            {movingId === appointment.id &&
            appointment.status === "booked" &&
            changeStillOpen(appointment.start, changeCutoffMinutes, now) ? (
              <div className="stack">
                <label>
                  {t("newDate")}
                  <input
                    type="date"
                    data-testid="reschedule-date"
                    min={today}
                    value={moveDate}
                    onChange={(event) =>
                      loadMoveSlots(appointment, event.target.value)
                    }
                  />
                </label>
                <div className="slots">
                  {moveSlots.map((slot) => (
                    <button
                      key={slot.start}
                      type="button"
                      className="secondary"
                      data-testid={"reschedule-slot-" + slot.start}
                      aria-pressed={moveStart === slot.start}
                      onClick={() => setMoveStart(slot.start)}
                    >
                      {formatLocal(slot.start, timeZone, language)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="confirm-reschedule"
                  disabled={!moveStart || pendingId === appointment.id}
                  onClick={() => move(appointment)}
                >
                  {t("confirmNewTime")}
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
