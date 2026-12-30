"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  BookingRequestError,
  bookingErrorMessage,
  bookingRequest,
  bookingTimeFormatter,
  type Booking,
} from "./booking-api";
import { SignInForm } from "./sign-in-form";

type CatalogName = { id: string; names: { en: string } };
type Result = { booking: Booking } | { error: string; status?: number };

export function BookingConfirmation({
  id,
  services,
  workers,
  timeZone,
}: {
  id: string;
  services: CatalogName[];
  workers: CatalogName[];
  timeZone: string;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [revision, setRevision] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    const request = new AbortController();
    bookingRequest(`/api/appointments/${encodeURIComponent(id)}`, { signal: request.signal })
      .then((response) => response.json())
      .then((booking: Booking) => {
        if (!request.signal.aborted) setResult({ booking });
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) {
          setResult({
            error: bookingErrorMessage(error, "Could not load the appointment."),
            status: error instanceof BookingRequestError ? error.status : undefined,
          });
        }
      });

    return () => request.abort();
  }, [id, revision]);

  function reload() {
    setResult(null);
    setRevision((value) => value + 1);
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      await bookingRequest("/api/auth/sign-out", { method: "POST" });
      setResult({ error: "Sign in to view this appointment.", status: 401 });
    } catch (error) {
      setSignOutError(bookingErrorMessage(error, "Could not sign out. Please try again."));
    } finally {
      setSigningOut(false);
    }
  }

  const booking = result && "booking" in result ? result.booking : null;
  const day = new Intl.DateTimeFormat(undefined, { timeZone, dateStyle: "long" });
  const time = bookingTimeFormatter(timeZone);

  return (
    <>
      <h1>{booking?.status === "booked" ? "Booking confirmed" : "Appointment"}</h1>
      {!result && <p role="status">Loading appointment…</p>}
      {result && "error" in result && (
        result.status === 401 ? (
          <section>
            <h2>Sign in to view this appointment</h2>
            <SignInForm onSignIn={reload} />
          </section>
        ) : (
          <>
            <p role="alert">{result.error}</p>
            <button type="button" onClick={reload}>Retry</button>
          </>
        )
      )}
      {booking && (
        <>
          <dl>
            <dt>Service</dt>
            <dd>{services.find((service) => service.id === booking.serviceId)?.names.en ?? booking.serviceId}</dd>
            <dt>Worker</dt>
            <dd>{workers.find((worker) => worker.id === booking.workerId)?.names.en ?? booking.workerId}</dd>
            <dt>When ({timeZone})</dt>
            <dd>
              {day.format(booking.start)}, {time.format(booking.start)} –{" "}
              {day.format(booking.start) !== day.format(booking.end) && `${day.format(booking.end)}, `}
              {time.format(booking.end)}
            </dd>
            <dt>Status</dt>
            <dd>{booking.status === "booked" ? "Booked" : "Cancelled"}</dd>
            <dt>Booking reference</dt>
            <dd>{booking.id}</dd>
          </dl>
          <button type="button" onClick={signOut} disabled={signingOut}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
          {signOutError && <p role="alert">{signOutError}</p>}
        </>
      )}
      <p><Link href="/">Back to booking</Link></p>
    </>
  );
}
