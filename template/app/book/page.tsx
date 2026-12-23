"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "../ui/api";
import { formatLocalTime, todayInZone } from "../ui/format";
import { useSession } from "../ui/session";
import type { Appointment, Service, Slot, Worker } from "../ui/types";

export default function BookPage() {
  const { principal, timeZone } = useSession();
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
        if (!cancelled) setError("The catalog could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal]);

  useEffect(() => {
    if (!serviceId || !workerId || !date) return;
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
          setError("Available times could not be loaded.");
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, serviceId, workerId]);

  const selectedService = useMemo(
    () => services.find((service) => service.id === serviceId),
    [serviceId, services],
  );

  if (!principal) return <p className="muted">Sign in to book.</p>;
  if (principal.role !== "customer") {
    return <p className="error">Only customers book from this page.</p>;
  }
  if (loading) return <p className="muted">Loading services…</p>;
  if (!bookingEnabled) {
    return (
      <p className="error" data-testid="booking-disabled">
        Booking is currently disabled.
      </p>
    );
  }

  const confirm = async () => {
    if (!slot) return;
    setPending(true);
    setError("");
    setConfirmed(null);
    try {
      const appointment = await api<Appointment>("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ start: slot, serviceId, workerId }),
      });
      setConfirmed(appointment);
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
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError("That time was taken during checkout. Choose another slot.");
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
      } else if (caught instanceof ApiError) {
        setError(caught.message);
      } else {
        setError("The appointment could not be booked.");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="stack">
      <h1>Book an appointment</h1>
      <p className="muted">
        Times are shown in {timeZone}. Adjacent appointments are allowed. A
        booking belongs to the signed-in customer.
      </p>
      <div className="card row">
        <label>
          Service
          <select
            data-testid="service-select"
            value={serviceId}
            onChange={(event) => setServiceId(event.target.value)}
          >
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} ({service.durationMinutes} min)
              </option>
            ))}
          </select>
        </label>
        <label>
          Worker
          <select
            data-testid="worker-select"
            value={workerId}
            onChange={(event) => setWorkerId(event.target.value)}
          >
            {workers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {worker.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            data-testid="date-input"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      </div>
      <div className="card stack">
        <h2>Available times</h2>
        {slotsLoading ? <p className="muted">Loading times…</p> : null}
        {!slotsLoading && slots.length === 0 ? (
          <p data-testid="no-availability" className="muted">
            No availability for {selectedService?.name ?? "this service"} on
            that date.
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
              {formatLocalTime(item.start, timeZone)}
            </button>
          ))}
        </div>
        <button
          data-testid="confirm-booking"
          disabled={!slot || pending}
          type="button"
          onClick={confirm}
        >
          {pending ? "Booking…" : "Confirm appointment"}
        </button>
      </div>
      {error ? (
        <p className="error" data-testid="booking-error">
          {error}
        </p>
      ) : null}
      {confirmed ? (
        <p className="ok" data-testid="booking-confirmed">
          Booked {formatLocalTime(confirmed.start, timeZone)}–
          {formatLocalTime(confirmed.end, timeZone)} with {confirmed.workerId}.
        </p>
      ) : null}
    </section>
  );
}
