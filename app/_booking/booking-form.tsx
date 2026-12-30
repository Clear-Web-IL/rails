"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import type { Interval } from "@/src/entities/models/appointment";
import type { Service } from "@/src/entities/models/service";
import type { WorkerMode } from "@/src/entities/models/settings";
import type { Worker } from "@/src/entities/models/worker";

import {
  BookingRequestError,
  bookingErrorMessage,
  bookingRequest,
  bookingTimeFormatter,
  postJson,
  type Booking,
} from "./booking-api";
import { SignInForm } from "./sign-in-form";

type Props = {
  services: Pick<Service, "id" | "names" | "durationMinutes" | "price">[];
  workers: Pick<Worker, "id" | "names" | "serviceIds">[];
  timeZone: string;
  workerMode: WorkerMode;
  today: string;
  signedIn: boolean;
};

type Availability = { query: string; revision: number } & (
  { slots: Interval[] } | { error: string }
);

export function BookingForm({ services, workers, timeZone, workerMode, today, signedIn }: Props) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState(today);
  const [start, setStart] = useState("");
  const [loaded, setLoaded] = useState<Availability | null>(null);
  const [revision, setRevision] = useState(0);
  const [hasSession, setHasSession] = useState(signedIn);
  const [pending, setPending] = useState<"book" | "sign-out" | null>(null);
  const [error, setError] = useState("");

  const eligibleWorkers = workers.filter((worker) => worker.serviceIds.includes(serviceId));
  const query = serviceId && date && (workerMode === "single" || workerId)
    ? new URLSearchParams({ serviceId, date, ...(workerId ? { workerId } : {}) }).toString()
    : "";
  const availability = loaded?.query === query && loaded.revision === revision ? loaded : null;
  const slots = availability && "slots" in availability ? availability.slots : [];
  const time = bookingTimeFormatter(timeZone);

  useEffect(() => {
    if (!query) return;

    const request = new AbortController();
    bookingRequest(`/api/availability?${query}`, { signal: request.signal })
      .then((response) => response.json())
      .then(({ slots }: { slots: Interval[] }) => {
        if (!request.signal.aborted) setLoaded({ query, revision, slots });
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) {
          setLoaded({
            query,
            revision,
            error: bookingErrorMessage(error, "Could not load available times."),
          });
        }
      });

    return () => request.abort();
  }, [query, revision]);

  function clearSlot() {
    setStart("");
    setLoaded(null);
  }

  function refreshAvailability() {
    clearSlot();
    setRevision((value) => value + 1);
  }

  async function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !hasSession || !slots.some((slot) => String(slot.start) === start)) {
      return;
    }

    setPending("book");
    setError("");

    try {
      const response = await postJson("/api/appointments", {
        start: Number(start),
        serviceId,
        ...(workerId ? { workerId } : {}),
      });
      const booking: Booking = await response.json();
      router.push(`/booking/${encodeURIComponent(booking.id)}`);
    } catch (error) {
      setPending(null);
      if (error instanceof BookingRequestError && error.status === 401) {
        setHasSession(false);
      } else if (error instanceof BookingRequestError && error.status === 409) {
        refreshAvailability();
        setError("That time is no longer available. Choose another time or date.");
      } else {
        setError(bookingErrorMessage(error, "Could not book the appointment. Please try again."));
      }
    }
  }

  async function signOut() {
    if (pending) return;
    setPending("sign-out");
    setError("");
    try {
      await bookingRequest("/api/auth/sign-out", { method: "POST" });
      setHasSession(false);
    } catch (error) {
      setError(bookingErrorMessage(error, "Could not sign out. Please try again."));
    } finally {
      setPending(null);
    }
  }

  if (!services.length) return <p>No services are available.</p>;

  return (
    <>
      <form className="booking-form" onSubmit={book}>
        <fieldset disabled={pending !== null}>
          <label>
            Service
            <select
              value={serviceId}
              onChange={(event) => {
                setServiceId(event.target.value);
                setWorkerId("");
                clearSlot();
                setError("");
              }}
              required
            >
              <option value="">Choose a service</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.names.en} · {service.durationMinutes} min · {service.price}
                </option>
              ))}
            </select>
          </label>
          <label>
            Worker {workerMode === "single" && "(optional)"}
            <select
              value={workerId}
              onChange={(event) => {
                setWorkerId(event.target.value);
                clearSlot();
                setError("");
              }}
              disabled={!serviceId || !eligibleWorkers.length}
              required={workerMode === "multiple"}
            >
              <option value="">{workerMode === "single" ? "Automatic" : "Choose a worker"}</option>
              {eligibleWorkers.map((worker) => (
                <option key={worker.id} value={worker.id}>{worker.names.en}</option>
              ))}
            </select>
          </label>
          {serviceId && workerMode === "multiple" && !eligibleWorkers.length && (
            <p>No workers are available for this service.</p>
          )}
          <label>
            Date
            <input
              type="date"
              min={today}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                clearSlot();
                setError("");
              }}
              required
            />
          </label>
          {query && !availability && <p role="status">Loading available times…</p>}
          {availability && "error" in availability && (
            <>
              <p role="alert">{availability.error}</p>
              <button type="button" onClick={refreshAvailability}>Retry availability</button>
            </>
          )}
          {availability && "slots" in availability && !slots.length && (
            <p role="status">No times are available on this date.</p>
          )}
          {slots.length > 0 && (
            <label>
              Time
              <select
                value={start}
                onChange={(event) => {
                  setStart(event.target.value);
                  setError("");
                }}
                required
              >
                <option value="">Choose a time</option>
                {slots.map((slot) => (
                  <option key={slot.start} value={slot.start}>
                    {time.format(slot.start)} – {time.format(slot.end)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button disabled={!start || !hasSession}>
            {pending === "book" ? "Booking…" : "Book appointment"}
          </button>
        </fieldset>
      </form>

      {error && <p role="alert">{error}</p>}
      {!hasSession && (
        <section>
          <h3>Sign in to book</h3>
          <SignInForm onSignIn={() => setHasSession(true)} />
        </section>
      )}
      {hasSession && (
        <p>
          <button type="button" onClick={signOut} disabled={pending !== null}>
            {pending === "sign-out" ? "Signing out…" : "Sign out"}
          </button>
        </p>
      )}
    </>
  );
}
