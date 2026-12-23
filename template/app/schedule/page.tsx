"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "../ui/api";
import { formatLocal, todayInZone } from "../ui/format";
import { useSession } from "../ui/session";
import type { Appointment, Service, Slot, Worker } from "../ui/types";

export default function SchedulePage() {
  const { principal, timeZone } = useSession();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState(() => todayInZone(timeZone));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [moving, setMoving] = useState<Appointment | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [moveStart, setMoveStart] = useState("");
  const [cancellationEnabled, setCancellationEnabled] = useState(true);
  const [rescheduleEnabled, setRescheduleEnabled] = useState(true);

  const visibleWorkers = useMemo(() => {
    if (!principal) return [];
    if (principal.role === "administrator") return workers;
    return workers.filter((worker) => principal.workerIds.includes(worker.id));
  }, [principal, workers]);

  const loadCatalog = async () => {
    const [catalog, staff, settings] = await Promise.all([
      api<{ services: Service[] }>("/api/services", { token: null }),
      api<{ workers: Worker[] }>("/api/workers", { token: null }),
      api<{ cancellationEnabled: boolean; rescheduleEnabled: boolean }>(
        "/api/settings",
        { token: null },
      ),
    ]);
    setServices(catalog.services);
    setWorkers(staff.workers);
    setCancellationEnabled(settings.cancellationEnabled);
    setRescheduleEnabled(settings.rescheduleEnabled);
    return staff.workers;
  };

  const loadSchedule = async (id: string, day: string) => {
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
      setAppointments(result.appointments);
    } catch (caught) {
      setAppointments([]);
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The schedule could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!principal || principal.role === "customer") return;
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
          setError("The schedule could not be loaded.");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal]);

  useEffect(() => {
    if (!principal || principal.role === "customer" || !workerId || !date) return;
    void loadSchedule(workerId, date);
  }, [principal, workerId, date]);

  const serviceName = (id: string) =>
    services.find((service) => service.id === id)?.name ?? id;

  const cancel = async (id: string) => {
    setNotice("");
    setError("");
    try {
      await api("/api/appointments/" + id + "/cancel", { method: "POST" });
      setNotice("The appointment was cancelled.");
      await loadSchedule(workerId, date);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The appointment could not be cancelled.",
      );
    }
  };

  const openMove = async (appointment: Appointment) => {
    setMoving(appointment);
    setMoveStart("");
    const result = await api<{ slots: Slot[] }>(
      "/api/availability?serviceId=" +
        encodeURIComponent(appointment.serviceId) +
        "&workerId=" +
        encodeURIComponent(appointment.workerId) +
        "&date=" +
        encodeURIComponent(date),
      { token: null },
    );
    setSlots(result.slots);
  };

  const move = async () => {
    if (!moving || !moveStart) return;
    setError("");
    setNotice("");
    try {
      await api("/api/appointments/" + moving.id, {
        method: "PATCH",
        body: JSON.stringify({ start: moveStart }),
      });
      setNotice("The appointment was moved.");
      setMoving(null);
      await loadSchedule(workerId, date);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The appointment could not be moved.",
      );
    }
  };

  if (!principal) return <p className="muted">Sign in to view schedules.</p>;
  if (principal.role === "customer") {
    return (
      <p className="error" data-testid="schedule-denied">
        Customers cannot view staff schedules.
      </p>
    );
  }

  return (
    <section className="stack">
      <h1>Staff schedule</h1>
      <p className="muted">
        Appointments are shown in {timeZone}. Changes stay available until two
        hours before the start. A conflict or cutoff rejection leaves the
        original booking in place.
      </p>
      <div className="card row">
        <label>
          Worker
          <select
            data-testid="schedule-worker"
            value={workerId}
            onChange={(event) => {
              setWorkerId(event.target.value);
            }}
          >
            {visibleWorkers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {worker.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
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
      {loading ? <p className="muted">Loading schedule…</p> : null}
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
            <th>Local time</th>
            <th>Service</th>
            <th>Status</th>
            <th>Owner</th>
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
                {formatLocal(appointment.start, timeZone)}
              </td>
              <td data-testid={"schedule-service-" + appointment.id}>
                {serviceName(appointment.serviceId)}
              </td>
              <td>{appointment.status}</td>
              <td>{appointment.ownerId ?? "staff-managed"}</td>
              <td>
                {appointment.status === "booked" ? (
                  <div className="row">
                    {cancellationEnabled ? (
                      <button
                        type="button"
                        data-testid={"staff-cancel-" + appointment.id}
                        onClick={() => cancel(appointment.id)}
                      >
                        Cancel
                      </button>
                    ) : null}
                    {rescheduleEnabled ? (
                      <button
                        className="secondary"
                        type="button"
                        data-testid={"staff-move-" + appointment.id}
                        onClick={() => openMove(appointment)}
                      >
                        Move
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && appointments.length === 0 ? (
        <p className="muted">No appointments on this date.</p>
      ) : null}
      {moving ? (
        <div className="card stack">
          <h2>Move appointment</h2>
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
                {formatLocal(slot.start, timeZone)}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="staff-confirm-move"
            disabled={!moveStart}
            onClick={move}
          >
            Confirm move
          </button>
        </div>
      ) : null}
    </section>
  );
}
