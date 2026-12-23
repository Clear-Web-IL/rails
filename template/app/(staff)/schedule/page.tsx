"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fill } from "@/content/messages";
import { api, ApiError } from "@/utils/api";
import { localizeApiError } from "@/utils/errors";
import { changeStillOpen, useNow } from "@/utils/cutoff";
import { dateInZone, formatLocal, todayInZone } from "@/utils/format";
import { useLocale } from "@/ui/locale";
import { displayName, serviceLabel, workerLabel } from "@/utils/names";
import { useSession } from "@/ui/session";
import type { Appointment, Service, Slot, Worker } from "@/utils/types";

export default function SchedulePage() {
  const { principal, timeZone } = useSession();
  const { t, language } = useLocale();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState(() => todayInZone(timeZone));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [moving, setMoving] = useState<Appointment | null>(null);
  const [moveDate, setMoveDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [moveStart, setMoveStart] = useState("");
  const [pending, setPending] = useState(false);
  const [cancellationEnabled, setCancellationEnabled] = useState(true);
  const [rescheduleEnabled, setRescheduleEnabled] = useState(true);
  const [changeCutoffMinutes, setChangeCutoffMinutes] = useState(0);
  const moveRequest = useRef(0);
  const scheduleRequest = useRef(0);
  const now = useNow();
  const today = todayInZone(timeZone);

  const visibleWorkers = useMemo(() => {
    if (!principal) return [];
    if (principal.role === "administrator") return workers;
    return workers.filter((worker) => principal.workerIds.includes(worker.id));
  }, [principal, workers]);

  const clearMove = () => {
    moveRequest.current += 1;
    setMoving(null);
    setMoveDate("");
    setSlots([]);
    setMoveStart("");
  };

  const loadCatalog = async () => {
    const [catalog, staff, settings] = await Promise.all([
      api<{ services: Service[] }>("/api/services", { token: null }),
      api<{ workers: Worker[] }>("/api/workers", { token: null }),
      api<{
        cancellationEnabled: boolean;
        rescheduleEnabled: boolean;
        changeCutoffMinutes: number;
      }>("/api/settings", { token: null }),
    ]);
    setServices(catalog.services);
    setWorkers(staff.workers);
    setCancellationEnabled(settings.cancellationEnabled);
    setRescheduleEnabled(settings.rescheduleEnabled);
    setChangeCutoffMinutes(settings.changeCutoffMinutes);
    return staff.workers;
  };

  const loadSchedule = async (id: string, day: string) => {
    const requestId = ++scheduleRequest.current;
    setLoading(true);
    setError("");
    try {
      const result = await api<{ appointments: Appointment[] }>(
        "/api/schedules/" +
          encodeURIComponent(id) +
          "/appointments?from=" +
          encodeURIComponent(day) +
          "&to=" +
          encodeURIComponent(day),
      );
      if (requestId !== scheduleRequest.current) return;
      setAppointments(result.appointments);
      setMoving((current) => {
        if (!current) return current;
        const next = result.appointments.find((item) => item.id === current.id);
        if (
          !next ||
          next.status !== "booked" ||
          next.workerId !== id ||
          current.workerId !== id
        ) {
          moveRequest.current += 1;
          setSlots([]);
          setMoveStart("");
          return null;
        }
        return next;
      });
    } catch (caught) {
      if (requestId !== scheduleRequest.current) return;
      setAppointments([]);
      clearMove();
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("scheduleFailed"),
      );
    } finally {
      if (requestId === scheduleRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!principal || principal.role === "customer") {
      clearMove();
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const staff = await loadCatalog();
        if (cancelled) return;
        const allowed =
          principal.role === "administrator"
            ? staff
            : staff.filter((worker) => principal.workerIds.includes(worker.id));
        const nextId = allowed[0]?.id ?? "";
        setWorkerId(nextId);
        if (!nextId) setLoading(false);
      } catch {
        if (!cancelled) {
          setError(t("scheduleFailed"));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  useEffect(() => {
    clearMove();
    setNotice("");
    if (!principal || principal.role === "customer" || !workerId) return;
    if (!date) {
      scheduleRequest.current += 1;
      setAppointments([]);
      setError("");
      setLoading(false);
      return;
    }
    void loadSchedule(workerId, date);
  }, [principal, workerId, date]);

  useEffect(() => {
    if (!moving) return;
    if (!changeStillOpen(moving.start, changeCutoffMinutes, now)) clearMove();
  }, [changeCutoffMinutes, moving, now]);

  const serviceName = (id: string) =>
    serviceLabel(
      services.find((service) => service.id === id),
      language,
      id,
    );

  const ownerLabel = (appointment: Appointment) => {
    if (!appointment.ownerId) return t("staffManaged");
    return displayName(appointment.ownerName, t("unknownCustomer"));
  };

  const cancel = async (id: string) => {
    if (pending) return;
    if (!window.confirm(t("confirmCancel"))) return;
    setPending(true);
    setNotice("");
    setError("");
    try {
      await api("/api/appointments/" + id + "/cancel", { method: "POST" });
      if (moving?.id === id) clearMove();
      setNotice(t("staffCancelledNotice"));
      await loadSchedule(workerId, date);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("cancelFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  const loadMoveSlots = async (appointment: Appointment, day: string) => {
    const requestId = ++moveRequest.current;
    setMoveDate(day);
    setMoveStart("");
    if (!day) {
      setSlots([]);
      return;
    }
    try {
      const result = await api<{ slots: Slot[] }>(
        "/api/availability?serviceId=" +
          encodeURIComponent(appointment.serviceId) +
          "&workerId=" +
          encodeURIComponent(appointment.workerId) +
          "&date=" +
          encodeURIComponent(day) +
          "&excludeAppointmentId=" +
          encodeURIComponent(appointment.id),
      );
      if (requestId !== moveRequest.current) return;
      setSlots(result.slots);
    } catch (caught) {
      if (requestId !== moveRequest.current) return;
      setSlots([]);
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("timesFailed"),
      );
    }
  };

  const openMove = async (appointment: Appointment) => {
    if (
      appointment.status !== "booked" ||
      pending ||
      !changeStillOpen(appointment.start, changeCutoffMinutes, now)
    ) {
      return;
    }
    setMoving(appointment);
    setError("");
    const appointmentDate = dateInZone(appointment.start, timeZone);
    const initialDate = appointmentDate < today ? today : appointmentDate;
    await loadMoveSlots(appointment, initialDate);
  };

  const move = async () => {
    if (!moving || !moveStart || pending) return;
    const targetId = moving.id;
    setPending(true);
    setError("");
    setNotice("");
    try {
      await api("/api/appointments/" + targetId, {
        method: "PATCH",
        body: JSON.stringify({ start: moveStart }),
      });
      setNotice(t("staffMovedNotice"));
      clearMove();
      await loadSchedule(workerId, date);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("moveFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  if (!principal) return <p className="muted">{t("signInToSchedule")}</p>;
  if (principal.role === "customer") {
    return (
      <p className="error" data-testid="schedule-denied">
        {t("scheduleDenied")}
      </p>
    );
  }

  return (
    <section className="stack">
      <h1>{t("scheduleTitle")}</h1>
      <p className="muted">{fill(t("scheduleLead"), { timeZone })}</p>
      <div className="card row">
        <label>
          {t("worker")}
          <select
            data-testid="schedule-worker"
            value={workerId}
            onChange={(event) => {
              setWorkerId(event.target.value);
            }}
          >
            {visibleWorkers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {workerLabel(worker, language, t("unknownWorker"))}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("date")}
          <input
            data-testid="schedule-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
            }}
          />
        </label>
      </div>
      {loading ? <p className="muted">{t("loadingSchedule")}</p> : null}
      {error ? (
        <p className="error" data-testid="schedule-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="ok" data-testid="schedule-notice">
          {notice}
        </p>
      ) : null}
      <table data-testid="staff-schedule">
        <thead>
          <tr>
            <th>{t("localTime")}</th>
            <th>{t("service")}</th>
            <th>{t("status")}</th>
            <th>{t("owner")}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => (
            <tr
              key={appointment.id}
              data-testid={"schedule-row-" + appointment.id}
            >
              <td data-testid={"schedule-time-" + appointment.id}>
                {formatLocal(appointment.start, timeZone, language)}
              </td>
              <td data-testid={"schedule-service-" + appointment.id}>
                {serviceName(appointment.serviceId)}
              </td>
              <td>
                {appointment.status === "booked" ? t("booked") : t("cancelled")}
              </td>
              <td>{ownerLabel(appointment)}</td>
              <td>
                {appointment.status === "booked" ? (
                  changeStillOpen(
                    appointment.start,
                    changeCutoffMinutes,
                    now,
                  ) ? (
                    <div className="row">
                      {cancellationEnabled ? (
                        <button
                          type="button"
                          data-testid={"staff-cancel-" + appointment.id}
                          disabled={pending}
                          onClick={() => cancel(appointment.id)}
                        >
                          {t("cancel")}
                        </button>
                      ) : null}
                      {rescheduleEnabled ? (
                        <button
                          className="secondary"
                          type="button"
                          data-testid={"staff-move-" + appointment.id}
                          disabled={pending}
                          onClick={() => openMove(appointment)}
                        >
                          {t("move")}
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <p
                      className="muted"
                      data-testid={"staff-change-closed-" + appointment.id}
                    >
                      {t("changeClosed")}
                    </p>
                  )
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && appointments.length === 0 ? (
        <p className="muted">{t("noSchedule")}</p>
      ) : null}
      {moving &&
      moving.workerId === workerId &&
      moving.status === "booked" &&
      changeStillOpen(moving.start, changeCutoffMinutes, now) ? (
        <div className="card stack" data-testid="staff-move-panel">
          <h2>{t("moveAppointment")}</h2>
          <label>
            {t("newDate")}
            <input
              type="date"
              data-testid="staff-move-date"
              min={today}
              value={moveDate}
              onChange={(event) => loadMoveSlots(moving, event.target.value)}
            />
          </label>
          <div className="slots">
            {slots.map((slot) => (
              <button
                key={slot.start}
                type="button"
                className="secondary"
                data-testid={"staff-slot-" + slot.start}
                aria-pressed={moveStart === slot.start}
                onClick={() => setMoveStart(slot.start)}
              >
                {formatLocal(slot.start, timeZone, language)}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="staff-confirm-move"
            disabled={!moveStart || pending}
            onClick={move}
          >
            {t("confirmMove")}
          </button>
        </div>
      ) : null}
    </section>
  );
}
