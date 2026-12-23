"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "../ui/api";
import { dateInZone, formatLocal, todayInZone } from "../ui/format";
import { useSession } from "../ui/session";
import type { Appointment, Service, Slot, Worker } from "../ui/types";

export default function AppointmentsPage() {
  const { principal, timeZone } = useSession();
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
  const [cancellationEnabled, setCancellationEnabled] = useState(true);
  const [rescheduleEnabled, setRescheduleEnabled] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [mine, catalog, staff, settings] = await Promise.all([
        api<{ appointments: Appointment[] }>("/api/appointments"),
        api<{ services: Service[] }>("/api/services", { token: null }),
        api<{ workers: Worker[] }>("/api/workers", { token: null }),
        api<{ cancellationEnabled: boolean; rescheduleEnabled: boolean }>(
          "/api/settings",
          { token: null },
        ),
      ]);
      setAppointments(mine.appointments);
      setServices(catalog.services);
      setWorkers(staff.workers);
      setCancellationEnabled(settings.cancellationEnabled);
      setRescheduleEnabled(settings.rescheduleEnabled);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Appointments could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (principal?.role === "customer") void load();
  }, [principal]);

  const serviceName = (id: string) =>
    services.find((service) => service.id === id)?.name ?? id;
  const workerName = (id: string) =>
    workers.find((worker) => worker.id === id)?.name ?? id;

  const cancel = async (id: string) => {
    setNotice("");
    setError("");
    try {
      await api("/api/appointments/" + id + "/cancel", { method: "POST" });
      setNotice("The appointment was cancelled and the slot is free again.");
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The appointment could not be cancelled.",
      );
    }
  };

  const openMove = async (appointment: Appointment) => {
    setMovingId(appointment.id);
    setMoveStart("");
    setError("");
    const date = dateInZone(appointment.start, timeZone);
    setMoveDate(date);
    const result = await api<{ slots: Slot[] }>(
      "/api/availability?serviceId=" +
        encodeURIComponent(appointment.serviceId) +
        "&workerId=" +
        encodeURIComponent(appointment.workerId) +
        "&date=" +
        encodeURIComponent(date),
      { token: null },
    );
    setMoveSlots(result.slots);
  };

  const refreshMoveSlots = async (appointment: Appointment, date: string) => {
    setMoveDate(date);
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
    setMoveSlots(result.slots);
  };

  const move = async (appointment: Appointment) => {
    if (!moveStart) return;
    setError("");
    setNotice("");
    try {
      await api("/api/appointments/" + appointment.id, {
        method: "PATCH",
        body: JSON.stringify({ start: moveStart }),
      });
      setNotice("The appointment was moved. The original slot is free again.");
      setMovingId(null);
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The appointment could not be moved.",
      );
    }
  };

  if (!principal) return <p className="muted">Sign in to see appointments.</p>;
  if (principal.role !== "customer") {
    return <p className="error">Customers manage their own appointments here.</p>;
  }

  return (
    <section className="stack">
      <h1>My appointments</h1>
      <p className="muted">
        Times are shown in {timeZone}. You can cancel or move a booked
        appointment until two hours before it starts. A rejected change leaves
        the original appointment in place.
      </p>
      {loading ? <p className="muted">Loading appointments…</p> : null}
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
        <p className="muted">You have no appointments yet.</p>
      ) : null}
      <div className="stack">
        {appointments.map((appointment) => (
          <article
            className="card stack"
            key={appointment.id}
            data-testid={"appointment-" + appointment.id}
          >
            <strong>
              {serviceName(appointment.serviceId)} with{" "}
              {workerName(appointment.workerId)}
            </strong>
            <span data-testid={"appointment-time-" + appointment.id}>
              {formatLocal(appointment.start, timeZone)}
            </span>
            <span data-testid={"appointment-status-" + appointment.id}>
              {appointment.status}
            </span>
            {appointment.status === "booked" ? (
              <div className="row">
                {cancellationEnabled ? (
                  <button
                    type="button"
                    data-testid={"cancel-" + appointment.id}
                    onClick={() => cancel(appointment.id)}
                  >
                    Cancel
                  </button>
                ) : null}
                {rescheduleEnabled ? (
                  <button
                    className="secondary"
                    type="button"
                    data-testid={"reschedule-" + appointment.id}
                    onClick={() => openMove(appointment)}
                  >
                    Reschedule
                  </button>
                ) : null}
              </div>
            ) : null}
            {movingId === appointment.id ? (
              <div className="stack">
                <label>
                  New date
                  <input
                    type="date"
                    data-testid="reschedule-date"
                    value={moveDate}
                    onChange={(event) =>
                      refreshMoveSlots(appointment, event.target.value)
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
                      {formatLocal(slot.start, timeZone)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="confirm-reschedule"
                  disabled={!moveStart}
                  onClick={() => move(appointment)}
                >
                  Confirm new time
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
