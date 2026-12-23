"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/utils/api";
import { changeStillOpen, useNow } from "@/utils/cutoff";
import { localizeApiError } from "@/utils/errors";
import { formatLocal } from "@/utils/format";
import { useLocale } from "@/ui/locale";
import { useSession } from "@/ui/session";
import type { Appointment } from "@/utils/types";

export default function AppointmentDetailPage() {
  const { principal, timeZone } = useSession();
  const { t, language } = useLocale();
  const params = useParams<{ id: string }>();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [changeCutoffMinutes, setChangeCutoffMinutes] = useState(0);
  const now = useNow();

  useEffect(() => {
    if (!principal) return;
    let cancelled = false;
    (async () => {
      try {
        const [next, settings] = await Promise.all([
          api<Appointment>("/api/appointments/" + params.id),
          api<{ changeCutoffMinutes: number }>("/api/settings", { token: null }),
        ]);
        if (!cancelled) {
          setAppointment(next);
          setChangeCutoffMinutes(settings.changeCutoffMinutes);
        }
      } catch (caught) {
        if (!cancelled) {
          setAppointment(null);
          setError(
            caught instanceof ApiError && caught.status === 404
              ? t("appointmentNotFound")
              : caught instanceof ApiError
                ? localizeApiError(caught.message, t)
                : t("appointmentFailed"),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, principal, t]);

  const mutate = async (kind: "cancel" | "move") => {
    if (!appointment) return;
    setError("");
    try {
      if (kind === "cancel") {
        if (!window.confirm(t("confirmCancel"))) return;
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
          ? localizeApiError(caught.message, t)
          : t("changeRejected"),
      );
    }
  };

  if (!principal) return <p className="muted">{t("signInToAppointment")}</p>;
  if (loading) return <p className="muted">{t("loadingAppointment")}</p>;

  return (
    <section className="card stack">
      <h1>{t("appointmentTitle")}</h1>
      {error ? (
        <p className="error" data-testid="appointment-detail-error">
          {error}
        </p>
      ) : null}
      {appointment ? (
        <>
          <p data-testid="appointment-detail-time">
            {formatLocal(appointment.start, timeZone, language)}
          </p>
          <p>{appointment.status === "booked" ? t("booked") : t("cancelled")}</p>
          {appointment.status === "booked" &&
          !changeStillOpen(appointment.start, changeCutoffMinutes, now) ? (
            <p className="muted" data-testid="detail-change-closed">
              {t("changeClosed")}
            </p>
          ) : (
            <div className="row">
              <button
                type="button"
                data-testid="detail-cancel"
                onClick={() => mutate("cancel")}
              >
                {t("cancel")}
              </button>
              <button
                className="secondary"
                type="button"
                data-testid="detail-move"
                onClick={() => mutate("move")}
              >
                {t("keepCurrentTime")}
              </button>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
