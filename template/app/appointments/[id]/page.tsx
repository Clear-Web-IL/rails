"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, ApiError } from "../../ui/api";
import { formatLocal } from "../../ui/format";
import { useSession } from "../../ui/session";
import type { Appointment } from "../../ui/types";

export default function AppointmentDetailPage() {
  const { principal, timeZone } = useSession();
  const params = useParams<{ id: string }>();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!principal) return;
    let cancelled = false;
    (async () => {
      try {
        const next = await api<Appointment>("/api/appointments/" + params.id);
        if (!cancelled) setAppointment(next);
      } catch (caught) {
        if (!cancelled) {
          setAppointment(null);
          setError(
            caught instanceof ApiError && caught.status === 404
              ? "Appointment not found"
              : caught instanceof ApiError
                ? caught.message
                : "The appointment could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, principal]);

  const mutate = async (kind: "cancel" | "move") => {
    if (!appointment) return;
    setError("");
    try {
      if (kind === "cancel") {
        await api("/api/appointments/" + appointment.id + "/cancel", {
          method: "POST",
        });
      } else {
        await api("/api/appointments/" + appointment.id, {
          method: "PATCH",
          body: JSON.stringify({ start: appointment.start }),
        });
      }
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The change was rejected.",
      );
    }
  };

  if (!principal) return <p className="muted">Sign in to view this appointment.</p>;
  if (loading) return <p className="muted">Loading appointment…</p>;

  return (
    <section className="card stack">
      <h1>Appointment</h1>
      {error ? (
        <p className="error" data-testid="appointment-detail-error">
          {error}
        </p>
      ) : null}
      {appointment ? (
        <>
          <p data-testid="appointment-detail-time">
            {formatLocal(appointment.start, timeZone)}
          </p>
          <p>{appointment.status}</p>
          <div className="row">
            <button
              type="button"
              data-testid="detail-cancel"
              onClick={() => mutate("cancel")}
            >
              Cancel
            </button>
            <button
              className="secondary"
              type="button"
              data-testid="detail-move"
              onClick={() => mutate("move")}
            >
              Keep current time
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
